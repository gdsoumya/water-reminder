export type Gender = "male" | "female" | "other";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type UnitPreference = "ml" | "floz";
export type SoundType = "bundled" | "system";

export interface UserProfile {
  id: number;
  gender: Gender;
  weightKg: number;
  activityLevel: ActivityLevel;
  dailyGoalMl: number;
  unitPreference: UnitPreference;
  createdAt: string;
  updatedAt: string;
}

export interface WaterIntake {
  id: number;
  amountMl: number;
  timestamp: string;
  createdAt: string;
}

export interface ReminderSchedule {
  id: number;
  enabled: boolean;
  intervalEnabled: boolean;
  customEnabled: boolean;
  wakeTime: string;
  sleepTime: string;
  intervalMinutes: number;
}

export interface CustomReminder {
  id: number;
  scheduleId: number;
  time: string;
  enabled: boolean;
}

export interface QuickAddPreset {
  id: number;
  amountMl: number;
  sortOrder: number;
}

export interface DndSettings {
  id: number;
  bypassEnabled: boolean;
  snoozeUntil: string | null;
}

export interface NotificationSettings {
  id: number;
  quickAddMl: number;
  soundType: SoundType;
  soundUri: string;
}
