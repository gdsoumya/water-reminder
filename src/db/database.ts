import type { SQLiteDatabase } from "expo-sqlite";
import { CREATE_TABLES, SEED_SINGLETON_ROWS, SEED_PRESETS } from "./schema";

async function runStatements(db: SQLiteDatabase, sql: string): Promise<void> {
  const statements = sql.split(";").map((s) => s.trim()).filter((s) => s.length > 0);
  for (const stmt of statements) {
    try {
      await db.execAsync(stmt + ";");
    } catch (e: any) {
      // Only swallow "already exists" — rethrow actual failures
      const msg = e?.message ?? "";
      if (!msg.includes("already exists")) {
        throw e;
      }
    }
  }
}

async function migrateIfNeeded(db: SQLiteDatabase): Promise<void> {
  // Migration 1: reminder_schedule mode → interval_enabled + custom_enabled
  try {
    const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(reminder_schedule)");
    const colNames = columns.map((c) => c.name);
    if (colNames.includes("mode") && !colNames.includes("interval_enabled")) {
      await db.runAsync("ALTER TABLE reminder_schedule ADD COLUMN interval_enabled INTEGER NOT NULL DEFAULT 1");
      await db.runAsync("ALTER TABLE reminder_schedule ADD COLUMN custom_enabled INTEGER NOT NULL DEFAULT 0");
      await db.runAsync("UPDATE reminder_schedule SET interval_enabled = 1, custom_enabled = 0 WHERE mode = 'interval'");
      await db.runAsync("UPDATE reminder_schedule SET interval_enabled = 0, custom_enabled = 1 WHERE mode = 'custom'");
    }
  } catch {}

  // Migration 2: notification_settings quick_add_ml
  try {
    const notifCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(notification_settings)");
    if (!notifCols.some((c) => c.name === "quick_add_ml")) {
      await db.runAsync("ALTER TABLE notification_settings ADD COLUMN quick_add_ml INTEGER NOT NULL DEFAULT 200");
    }
  } catch {}
}

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await runStatements(db, CREATE_TABLES);
  await migrateIfNeeded(db);
  await runStatements(db, SEED_SINGLETON_ROWS);

  try {
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM quick_add_presets"
    );
    if (row?.count === 0) {
      await runStatements(db, SEED_PRESETS);
    }
  } catch {}
}
