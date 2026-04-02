import { useState, useEffect, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { getTodayIntakes, getTodayTotal, addIntake, deleteIntake } from "../db/intake-repository";
import { getPresets } from "../db/preset-repository";
import { scheduleReminders, getNextReminderTime } from "../services/notification-service";
import { updateWidgetData } from "../services/widget-bridge";
import type { WaterIntake } from "../types";

export function useTodayIntake() {
  const db = useSQLiteContext();
  const [intakes, setIntakes] = useState<WaterIntake[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [intakeList, todayTotal] = await Promise.all([
        getTodayIntakes(db),
        getTodayTotal(db),
      ]);
      setIntakes(intakeList);
      setTotal(todayTotal);
    } catch {
      // DB not ready
    } finally {
      setLoading(false);
    }
  }, [db]);

  useEffect(() => { refresh(); }, [refresh]);

  const syncWidget = useCallback(async () => {
    try {
      const newTotal = await getTodayTotal(db);
      const profile = await db.getFirstAsync<{ daily_goal_ml: number }>(
        "SELECT daily_goal_ml FROM user_profile WHERE id = 1"
      );
      const presets = await getPresets(db);
      const next = await getNextReminderTime(db);
      const nextStr = next ? `${next.time} ${next.isToday ? "today" : next.date}` : "";
      await updateWidgetData(newTotal, profile?.daily_goal_ml ?? 2000, presets[0]?.amountMl ?? 200, nextStr);
    } catch {
      // Widget update failed — non-critical
    }
  }, [db]);

  const add = useCallback(async (amountMl: number) => {
    try {
      await addIntake(db, amountMl);
      await refresh();
      await scheduleReminders(db);
      await syncWidget();
    } catch {
      // Best effort
    }
  }, [db, refresh, syncWidget]);

  const remove = useCallback(async (id: number) => {
    try {
      await deleteIntake(db, id);
      await refresh();
      await scheduleReminders(db);
      await syncWidget();
    } catch {
      // Best effort
    }
  }, [db, refresh, syncWidget]);

  return { intakes, total, loading, add, remove, refresh };
}
