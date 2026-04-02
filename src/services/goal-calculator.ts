import type { ActivityLevel } from "../types";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.0,
  light: 1.1,
  moderate: 1.2,
  active: 1.35,
};

export function calculateDailyGoal(weightKg: number, activityLevel: ActivityLevel): number {
  const base = weightKg * 30;
  const adjusted = base * ACTIVITY_MULTIPLIERS[activityLevel];
  return Math.round(adjusted / 50) * 50;
}
