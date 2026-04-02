import type { SQLiteDatabase } from "expo-sqlite";
import type { WaterIntake } from "../types";
import { localDateStr } from "../utils/units";

interface IntakeRow { id: number; amount_ml: number; timestamp: string; created_at: string; }

function mapRow(row: IntakeRow): WaterIntake {
  return { id: row.id, amountMl: row.amount_ml, timestamp: row.timestamp, createdAt: row.created_at };
}

export async function addIntake(db: SQLiteDatabase, amountMl: number, timestamp?: string): Promise<number> {
  const result = await db.runAsync(
    timestamp ? "INSERT INTO water_intake (amount_ml, timestamp) VALUES (?, ?)" : "INSERT INTO water_intake (amount_ml) VALUES (?)",
    timestamp ? [amountMl, timestamp] : [amountMl]
  );
  return result.lastInsertRowId;
}

export async function deleteIntake(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync("DELETE FROM water_intake WHERE id = ?", [id]);
}

export async function getTodayIntakes(db: SQLiteDatabase): Promise<WaterIntake[]> {
  const rows = await db.getAllAsync<IntakeRow>(
    "SELECT * FROM water_intake WHERE date(timestamp, 'localtime') = date('now', 'localtime') ORDER BY timestamp DESC"
  );
  return rows.map(mapRow);
}

export async function getTodayTotal(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    "SELECT COALESCE(SUM(amount_ml), 0) as total FROM water_intake WHERE date(timestamp, 'localtime') = date('now', 'localtime')"
  );
  return row?.total ?? 0;
}

export async function getDailyTotals(db: SQLiteDatabase, startDate: string, endDate: string): Promise<{ date: string; total: number }[]> {
  return db.getAllAsync<{ date: string; total: number }>(
    `SELECT date(timestamp, 'localtime') as date, SUM(amount_ml) as total
     FROM water_intake WHERE date(timestamp, 'localtime') BETWEEN ? AND ?
     GROUP BY date(timestamp, 'localtime') ORDER BY date ASC`, [startDate, endDate]
  );
}

export async function getMonthlyTotals(db: SQLiteDatabase, year: number): Promise<{ month: number; total: number }[]> {
  return db.getAllAsync<{ month: number; total: number }>(
    `SELECT CAST(strftime('%m', timestamp, 'localtime') AS INTEGER) as month, SUM(amount_ml) as total
     FROM water_intake WHERE strftime('%Y', timestamp, 'localtime') = ?
     GROUP BY month ORDER BY month ASC`, [String(year)]
  );
}

export async function getHourlyBreakdown(db: SQLiteDatabase, date: string): Promise<{ hour: number; total: number }[]> {
  return db.getAllAsync<{ hour: number; total: number }>(
    `SELECT CAST(strftime('%H', timestamp, 'localtime') AS INTEGER) as hour, SUM(amount_ml) as total
     FROM water_intake WHERE date(timestamp, 'localtime') = ?
     GROUP BY hour ORDER BY hour ASC`, [date]
  );
}

export async function getStreakDays(db: SQLiteDatabase, dailyGoalMl: number): Promise<number> {
  const rows = await db.getAllAsync<{ date: string; total: number }>(
    `SELECT date(timestamp, 'localtime') as date, SUM(amount_ml) as total
     FROM water_intake GROUP BY date(timestamp, 'localtime') ORDER BY date DESC`
  );
  let streak = 0;
  const today = new Date();
  const todayStr = localDateStr(today);

  // Check if today's goal is already met — include it in streak
  const todayRow = rows.find((r) => r.date === todayStr);
  const todayMet = todayRow && todayRow.total >= dailyGoalMl;
  if (todayMet) streak++;

  // Count consecutive past days (starting from yesterday)
  for (let i = 1; i <= rows.length; i++) {
    const expected = new Date(today);
    expected.setDate(expected.getDate() - i);
    const expectedStr = localDateStr(expected);
    const row = rows.find((r) => r.date === expectedStr);
    if (row && row.total >= dailyGoalMl) { streak++; } else { break; }
  }
  return streak;
}

export async function getGoalCompletionRate(db: SQLiteDatabase, dailyGoalMl: number, days: number): Promise<number> {
  const rows = await db.getAllAsync<{ date: string; total: number }>(
    `SELECT date(timestamp, 'localtime') as date, SUM(amount_ml) as total
     FROM water_intake WHERE date(timestamp, 'localtime') >= date('now', 'localtime', ?)
     GROUP BY date(timestamp, 'localtime')`, [`-${days} days`]
  );
  if (rows.length === 0) return 0;
  const metGoal = rows.filter((r) => r.total >= dailyGoalMl).length;
  return Math.min(100, Math.round((metGoal / days) * 100));
}
