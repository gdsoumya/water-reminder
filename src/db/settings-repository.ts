import type { SQLiteDatabase } from "expo-sqlite";
import type { DndSettings, NotificationSettings, SoundType } from "../types";

const DEFAULT_DND: DndSettings = { id: 1, bypassEnabled: false, snoozeUntil: null };
const DEFAULT_NOTIF: NotificationSettings = { id: 1, quickAddMl: 200, soundType: "bundled", soundUri: "water_fill" };

export async function getDndSettings(db: SQLiteDatabase): Promise<DndSettings> {
  const row = await db.getFirstAsync<{ id: number; bypass_enabled: number; snooze_until: string | null }>(
    "SELECT * FROM dnd_settings WHERE id = 1"
  );
  if (!row) return DEFAULT_DND;
  return { id: row.id, bypassEnabled: row.bypass_enabled === 1, snoozeUntil: row.snooze_until };
}

export async function updateDndBypass(db: SQLiteDatabase, enabled: boolean): Promise<void> {
  await db.runAsync("UPDATE dnd_settings SET bypass_enabled = ? WHERE id = 1", [enabled ? 1 : 0]);
}

export async function setDndSnooze(db: SQLiteDatabase, hours: number): Promise<void> {
  if (!Number.isInteger(hours) || hours <= 0 || hours > 168) return;
  const snoozeUntil = new Date(Date.now() + hours * 3600000).toISOString();
  await db.runAsync("UPDATE dnd_settings SET snooze_until = ? WHERE id = 1", [snoozeUntil]);
}

export async function clearDndSnooze(db: SQLiteDatabase): Promise<void> {
  await db.runAsync("UPDATE dnd_settings SET snooze_until = NULL WHERE id = 1");
}

export async function isDndSnoozed(db: SQLiteDatabase): Promise<boolean> {
  const row = await db.getFirstAsync<{ snooze_until: string | null }>(
    "SELECT snooze_until FROM dnd_settings WHERE id = 1"
  );
  if (!row?.snooze_until) return false;
  return new Date(row.snooze_until) > new Date();
}

export async function getNotificationSettings(db: SQLiteDatabase): Promise<NotificationSettings> {
  const row = await db.getFirstAsync<{ id: number; quick_add_ml: number; sound_type: string; sound_uri: string }>(
    "SELECT * FROM notification_settings WHERE id = 1"
  );
  if (!row) return DEFAULT_NOTIF;
  return { id: row.id, quickAddMl: row.quick_add_ml ?? 200, soundType: row.sound_type as SoundType, soundUri: row.sound_uri };
}

export async function updateNotificationSound(db: SQLiteDatabase, soundType: SoundType, soundUri: string): Promise<void> {
  await db.runAsync("UPDATE notification_settings SET sound_type = ?, sound_uri = ? WHERE id = 1", [soundType, soundUri]);
}

export async function updateQuickAddAmount(db: SQLiteDatabase, amount: number): Promise<void> {
  await db.runAsync("UPDATE notification_settings SET quick_add_ml = ? WHERE id = 1", [amount]);
}
