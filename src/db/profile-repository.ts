import type { SQLiteDatabase } from "expo-sqlite";
import type { UserProfile, Gender, ActivityLevel, UnitPreference } from "../types";

export async function getProfile(db: SQLiteDatabase): Promise<UserProfile | null> {
  const row = await db.getFirstAsync<{
    id: number; gender: string; weight_kg: number; activity_level: string;
    daily_goal_ml: number; unit_preference: string; created_at: string; updated_at: string;
  }>("SELECT * FROM user_profile WHERE id = 1");
  if (!row) return null;
  return {
    id: row.id, gender: row.gender as Gender, weightKg: row.weight_kg,
    activityLevel: row.activity_level as ActivityLevel, dailyGoalMl: row.daily_goal_ml,
    unitPreference: row.unit_preference as UnitPreference, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export async function upsertProfile(db: SQLiteDatabase, profile: {
  gender: Gender; weightKg: number; activityLevel: ActivityLevel; dailyGoalMl: number; unitPreference?: UnitPreference;
}): Promise<void> {
  await db.runAsync(
    `INSERT INTO user_profile (id, gender, weight_kg, activity_level, daily_goal_ml, unit_preference, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       gender = excluded.gender, weight_kg = excluded.weight_kg, activity_level = excluded.activity_level,
       daily_goal_ml = excluded.daily_goal_ml, unit_preference = COALESCE(excluded.unit_preference, unit_preference),
       updated_at = datetime('now')`,
    [profile.gender, profile.weightKg, profile.activityLevel, profile.dailyGoalMl, profile.unitPreference ?? "ml"]
  );
}

export async function updateUnitPreference(db: SQLiteDatabase, unit: UnitPreference): Promise<void> {
  await db.runAsync("UPDATE user_profile SET unit_preference = ?, updated_at = datetime('now') WHERE id = 1", [unit]);
}
