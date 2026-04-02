import type { SQLiteDatabase } from "expo-sqlite";
import type { ReminderSchedule, CustomReminder } from "../types";

const DEFAULT_SCHEDULE: ReminderSchedule = {
  id: 1, enabled: true, intervalEnabled: true, customEnabled: false,
  wakeTime: "07:00", sleepTime: "22:00", intervalMinutes: 60,
};

export async function getReminderSchedule(db: SQLiteDatabase): Promise<ReminderSchedule> {
  const row = await db.getFirstAsync<{
    id: number; enabled: number; interval_enabled: number; custom_enabled: number;
    wake_time: string; sleep_time: string; interval_minutes: number;
  }>("SELECT * FROM reminder_schedule WHERE id = 1");
  if (!row) return DEFAULT_SCHEDULE;
  return {
    id: row.id, enabled: row.enabled === 1,
    intervalEnabled: row.interval_enabled === 1, customEnabled: row.custom_enabled === 1,
    wakeTime: row.wake_time, sleepTime: row.sleep_time, intervalMinutes: row.interval_minutes,
  };
}

const SCHEDULE_FIELD_MAP: Record<string, { col: string; toBool?: boolean }> = {
  enabled: { col: "enabled", toBool: true },
  intervalEnabled: { col: "interval_enabled", toBool: true },
  customEnabled: { col: "custom_enabled", toBool: true },
  wakeTime: { col: "wake_time" },
  sleepTime: { col: "sleep_time" },
  intervalMinutes: { col: "interval_minutes" },
};

export async function updateReminderSchedule(
  db: SQLiteDatabase,
  schedule: Partial<{
    enabled: boolean;
    intervalEnabled: boolean;
    customEnabled: boolean;
    wakeTime: string;
    sleepTime: string;
    intervalMinutes: number;
  }>
): Promise<void> {
  const fields: string[] = [];
  const values: (string | number)[] = [];
  for (const [key, val] of Object.entries(schedule)) {
    if (val === undefined) continue;
    const mapping = SCHEDULE_FIELD_MAP[key];
    if (!mapping) continue;
    fields.push(`${mapping.col} = ?`);
    values.push(mapping.toBool ? (val ? 1 : 0) : (val as string | number));
  }
  if (fields.length === 0) return;
  await db.runAsync(`UPDATE reminder_schedule SET ${fields.join(", ")} WHERE id = 1`, values);
}

export async function getCustomReminders(db: SQLiteDatabase): Promise<CustomReminder[]> {
  const rows = await db.getAllAsync<{ id: number; schedule_id: number; time: string; enabled: number; }>(
    "SELECT * FROM custom_reminders ORDER BY time ASC"
  );
  return rows.map((row) => ({ id: row.id, scheduleId: row.schedule_id, time: row.time, enabled: row.enabled === 1 }));
}

export async function addCustomReminder(db: SQLiteDatabase, time: string): Promise<number> {
  const result = await db.runAsync("INSERT INTO custom_reminders (schedule_id, time) VALUES (1, ?)", [time]);
  return result.lastInsertRowId;
}

export async function toggleCustomReminder(db: SQLiteDatabase, id: number, enabled: boolean): Promise<void> {
  await db.runAsync("UPDATE custom_reminders SET enabled = ? WHERE id = ?", [enabled ? 1 : 0, id]);
}

export async function deleteCustomReminder(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync("DELETE FROM custom_reminders WHERE id = ?", [id]);
}
