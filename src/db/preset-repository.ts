import type { SQLiteDatabase } from "expo-sqlite";
import type { QuickAddPreset } from "../types";

export async function getPresets(db: SQLiteDatabase): Promise<QuickAddPreset[]> {
  const rows = await db.getAllAsync<{ id: number; amount_ml: number; sort_order: number; }>(
    "SELECT * FROM quick_add_presets ORDER BY sort_order ASC"
  );
  return rows.map((row) => ({ id: row.id, amountMl: row.amount_ml, sortOrder: row.sort_order }));
}

export async function addPreset(db: SQLiteDatabase, amountMl: number): Promise<number> {
  const max = await db.getFirstAsync<{ m: number }>("SELECT COALESCE(MAX(sort_order), 0) as m FROM quick_add_presets");
  const result = await db.runAsync("INSERT INTO quick_add_presets (amount_ml, sort_order) VALUES (?, ?)", [amountMl, (max?.m ?? 0) + 1]);
  return result.lastInsertRowId;
}

export async function deletePreset(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync("DELETE FROM quick_add_presets WHERE id = ?", [id]);
}
