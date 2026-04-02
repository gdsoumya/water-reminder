import notifee, { TriggerType, TimestampTrigger, RepeatFrequency, AndroidImportance, AndroidCategory, EventType } from "@notifee/react-native";
import type { SQLiteDatabase } from "expo-sqlite";
import { getTodayTotal } from "../db/intake-repository";
import { getDndSettings, isDndSnoozed, setDndSnooze, getNotificationSettings } from "../db/settings-repository";
import { addIntake } from "../db/intake-repository";
import { getReminderSchedule, getCustomReminders } from "../db/reminder-repository";
import { updateWidgetData } from "./widget-bridge";
import { raiseVolumeTemporarily, scheduleVolumeBoosts, cancelVolumeBoosts } from "./dnd-bypass";
import { Platform } from "react-native";

let ChannelHelper: any = null;
try {
  ChannelHelper = require("water-reminder-native-modules").ChannelHelperModule;
} catch {
  // Not available
}

/**
 * Android notification channels are immutable after creation (sound can't change).
 * So we create channels with unique IDs based on the sound setting.
 * For system sounds (content:// URIs), we use our native ChannelHelper
 * which calls NotificationChannel.setSound(Uri) directly.
 */

function makeChannelId(base: string, soundType: string, soundUri: string): string {
  const soundKey = soundType === "bundled" ? soundUri : soundUri.replace(/[^a-zA-Z0-9]/g, "_");
  return `${base}-${soundKey}`;
}

export async function setupNotificationChannels(db?: SQLiteDatabase): Promise<void> {
  let soundType = "bundled";
  let soundUri = "water_fill";

  if (db) {
    const settings = await getNotificationSettings(db);
    soundType = settings.soundType;
    soundUri = settings.soundUri;
  }

  const normalId = makeChannelId("water-reminder-normal", soundType, soundUri);
  const bypassId = makeChannelId("water-reminder-bypass", soundType, soundUri);

  if (soundType === "system" && ChannelHelper && Platform.OS === "android") {
    // Use native ChannelHelper to create channels with content:// URI sound
    try {
      await ChannelHelper.createChannel(normalId, "Water Reminders", soundUri, false);
      await ChannelHelper.createChannel(bypassId, "Water Reminders (DND Bypass)", soundUri, true);
      return;
    } catch {
      // Fall through to Notifee
    }
  }

  // Bundled sounds — use Notifee (references res/raw/ filename)
  const soundName = soundType === "bundled" ? soundUri : "default";
  await notifee.createChannel({
    id: normalId,
    name: "Water Reminders",
    importance: AndroidImportance.HIGH,
    sound: soundName,
  });
  await notifee.createChannel({
    id: bypassId,
    name: "Water Reminders (DND Bypass)",
    importance: AndroidImportance.HIGH,
    sound: soundName,
    bypassDnd: true,
  });
}

async function getActiveChannelId(db: SQLiteDatabase): Promise<string> {
  const settings = await getNotificationSettings(db);
  const dnd = await getDndSettings(db);
  const base = dnd.bypassEnabled && !(await isDndSnoozed(db))
    ? "water-reminder-bypass"
    : "water-reminder-normal";
  return makeChannelId(base, settings.soundType, settings.soundUri);
}

/**
 * Collect all reminder times from both interval and custom sources.
 * Returns sorted, deduplicated "HH:MM" strings.
 */
export async function getAllReminderTimes(db: SQLiteDatabase): Promise<string[]> {
  const schedule = await getReminderSchedule(db);
  if (!schedule.enabled) return [];

  const timeSet = new Set<string>();

  // Interval times
  if (schedule.intervalEnabled) {
    const [wakeH, wakeM] = schedule.wakeTime.split(":").map(Number);
    const [sleepH, sleepM] = schedule.sleepTime.split(":").map(Number);
    const wakeMinutes = wakeH * 60 + wakeM;
    let sleepMinutes = sleepH * 60 + sleepM;
    // Handle overnight: if sleep is before wake, it means next day
    if (sleepMinutes <= wakeMinutes) {
      sleepMinutes += 24 * 60;
    }
    for (let m = wakeMinutes; m < sleepMinutes; m += schedule.intervalMinutes) {
      const h = Math.floor(m / 60) % 24;
      const min = m % 60;
      timeSet.add(`${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`);
    }
  }

  // Custom times
  if (schedule.customEnabled) {
    const customReminders = await getCustomReminders(db);
    for (const r of customReminders) {
      if (r.enabled) timeSet.add(r.time);
    }
  }

  return Array.from(timeSet).sort();
}

/**
 * Get the next upcoming reminder as { time, date } or null if none.
 * date is formatted as "DD Mon" (e.g. "31 Mar").
 */
export async function getNextReminderTime(
  db: SQLiteDatabase
): Promise<{ time: string; date: string; isToday: boolean } | null> {
  let times: string[];
  try {
    times = await getAllReminderTimes(db);
  } catch {
    return null;
  }
  if (times.length === 0) return null;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const formatDate = (d: Date) =>
    d.toLocaleDateString(undefined, { day: "numeric", month: "short" });

  for (const time of times) {
    const [h, m] = time.split(":").map(Number);
    if (h * 60 + m > nowMinutes) {
      return { time, date: formatDate(now), isToday: true };
    }
  }

  // All times have passed today — next is first time tomorrow
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return { time: times[0], date: formatDate(tomorrow), isToday: false };
}

let _scheduleChain: Promise<void> = Promise.resolve();

export function scheduleReminders(db: SQLiteDatabase): Promise<void> {
  // Chain calls so they never overlap — each waits for the previous to finish
  _scheduleChain = _scheduleChain.then(() => _scheduleRemindersImpl(db).catch(() => {}));
  return _scheduleChain;
}

async function _scheduleRemindersImpl(db: SQLiteDatabase): Promise<void> {
  await notifee.cancelAllNotifications();
  await cancelVolumeBoosts();
  await setupNotificationChannels(db);

  const times = await getAllReminderTimes(db);
  if (times.length === 0) return;

  const activeChannelId = await getActiveChannelId(db);
  const isBypass = activeChannelId.includes("bypass");
  const profile = await db.getFirstAsync<{ daily_goal_ml: number }>(
    "SELECT daily_goal_ml FROM user_profile WHERE id = 1"
  );
  const notifSettings = await getNotificationSettings(db);
  const quickAddAmount = notifSettings.quickAddMl;

  const now = new Date();
  const boostTimestamps: number[] = [];

  for (const time of times) {
    const [h, m] = time.split(":").map(Number);
    const triggerDate = new Date();
    triggerDate.setHours(h, m, 0, 0);
    if (triggerDate <= now) {
      triggerDate.setDate(triggerDate.getDate() + 1);
    }

    const triggerTimestamp = triggerDate.getTime();

    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: triggerTimestamp,
      repeatFrequency: RepeatFrequency.DAILY,
    };

    await notifee.createTriggerNotification(
      {
        title: "Time to drink water! 💧",
        body: "Stay hydrated! Tap to log water.",
        android: {
          channelId: activeChannelId,
          category: AndroidCategory.REMINDER,
          showTimestamp: true,
          timestamp: triggerTimestamp,
          pressAction: { id: "default" },
          actions: [
            { title: `Drink ${quickAddAmount}ml`, pressAction: { id: "quick-add" } },
            ...(isBypass
              ? [{ title: "Snooze DND", pressAction: { id: "snooze-dnd" } }]
              : []),
          ],
        },
      },
      trigger
    );

    if (isBypass) {
      boostTimestamps.push(triggerTimestamp);
    }
  }

  // Schedule native AlarmManager alarms to raise volume before each
  // bypass notification — works even when app is killed
  if (boostTimestamps.length > 0) {
    await scheduleVolumeBoosts(boostTimestamps);
  }
}

/** Used by foreground handler only (app is open, DB is safe to use) */
async function handleForegroundEvent(
  db: SQLiteDatabase,
  type: EventType,
  actionId: string | undefined,
  channelId: string | undefined
) {
  if (type !== EventType.DELIVERED && type !== EventType.PRESS && type !== EventType.ACTION_PRESS) {
    return;
  }

  if (type === EventType.DELIVERED && channelId?.includes("bypass")) {
    await raiseVolumeTemporarily(5000);
    return;
  }

  if (type === EventType.PRESS || (type === EventType.ACTION_PRESS && actionId === "quick-add")) {
    try {
      const notifSettings = await getNotificationSettings(db);
      await addIntake(db, notifSettings.quickAddMl);
      const newTotal = await getTodayTotal(db);
      const profile = await db.getFirstAsync<{ daily_goal_ml: number }>(
        "SELECT daily_goal_ml FROM user_profile WHERE id = 1"
      );
      await updateWidgetData(newTotal, profile?.daily_goal_ml ?? 2000, notifSettings.quickAddMl);
    } catch {}
    return;
  }

  if (type === EventType.ACTION_PRESS && actionId === "snooze-dnd") {
    try {
      await setDndSnooze(db, 12);
      await scheduleReminders(db);
    } catch {}
  }
}

export function setupBackgroundHandler() {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    // Only handle events we care about
    if (type !== EventType.DELIVERED && type !== EventType.PRESS && type !== EventType.ACTION_PRESS) {
      return;
    }

    const actionId = detail.pressAction?.id;
    const channelId = detail.notification?.android?.channelId;

    // Volume boost on DND bypass delivery
    if (type === EventType.DELIVERED && channelId?.includes("bypass")) {
      await raiseVolumeTemporarily(5000);
      return;
    }

    // Quick-add (body tap or action button) — use native receiver
    if (type === EventType.PRESS || (type === EventType.ACTION_PRESS && actionId === "quick-add")) {
      try {
        let DndBypass: any = null;
        try { DndBypass = require("water-reminder-native-modules").DndBypassModule; } catch {}
        if (DndBypass) {
          await DndBypass.triggerDrinkAction();
        }
      } catch (e) {
        console.warn("[WR] Background drink action failed:", e);
      }
      return;
    }

    // Snooze DND — this one needs DB but is rare
    if (type === EventType.ACTION_PRESS && actionId === "snooze-dnd") {
      let db: any = null;
      try {
        const { openDatabaseSync } = require("expo-sqlite");
        db = openDatabaseSync("water-reminder.db");
        await setDndSnooze(db, 12);
        await scheduleReminders(db);
      } catch {
        // Snooze failed — non-critical
      } finally {
        try { db?.closeSync?.(); } catch {}
      }
    }
  });
}

export function setupForegroundHandler(db: SQLiteDatabase) {
  return notifee.onForegroundEvent(async ({ type, detail }) => {
    try {
      await handleForegroundEvent(
        db,
        type,
        detail.pressAction?.id,
        detail.notification?.android?.channelId
      );
    } catch {}
  });
}
