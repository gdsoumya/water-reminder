import { useEffect, useState, useCallback } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { ProgressRing } from "../../src/components/ProgressRing";
import { QuickAddButtons } from "../../src/components/QuickAddButtons";
import { CustomAmountInput } from "../../src/components/CustomAmountInput";
import { IntakeLog } from "../../src/components/IntakeLog";
import { useTodayIntake } from "../../src/hooks/useTodayIntake";
import { useProfile } from "../../src/hooks/useProfile";
import { useSQLiteContext } from "expo-sqlite";
import { getPresets } from "../../src/db/preset-repository";
import { getTodayTotal } from "../../src/db/intake-repository";
import { getNextReminderTime } from "../../src/services/notification-service";
import { updateWidgetData } from "../../src/services/widget-bridge";
import { Ionicons } from "@expo/vector-icons";
import { unitLabel, mlToFloz } from "../../src/utils/units";
import { colors } from "../../src/theme/colors";
import type { QuickAddPreset } from "../../src/types";

export default function HomeScreen() {
  const db = useSQLiteContext();
  const { profile, loading: profileLoading, refresh: refreshProfile } = useProfile();
  const { intakes, total, loading: intakeLoading, add, remove, refresh } = useTodayIntake();
  const [presets, setPresets] = useState<QuickAddPreset[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [nextReminder, setNextReminder] = useState<{ time: string; date: string; isToday: boolean } | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        await refreshProfile();
        await refresh();
        const [presetList, next] = await Promise.all([
          getPresets(db),
          getNextReminderTime(db),
        ]);
        setPresets(presetList);
        setNextReminder(next);
        // Sync widget with fresh DB data
        const [currentTotal, freshProfile] = await Promise.all([
          getTodayTotal(db),
          (await import("../../src/db/profile-repository")).getProfile(db),
        ]);
        if (freshProfile) {
          const nextStr = next ? `${next.time} ${next.isToday ? "today" : next.date}` : "";
          await updateWidgetData(currentTotal, freshProfile.dailyGoalMl, presetList[0]?.amountMl ?? 200, nextStr);
        }
      })().catch(() => {});
    }, [db, refresh, refreshProfile])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    const next = await getNextReminderTime(db);
    setNextReminder(next);
    setRefreshing(false);
  };

  if (profileLoading || intakeLoading || !profile) return null;

  const unit = profile.unitPreference;
  const goal = profile.dailyGoalMl;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentPrimary} />}>
        <Text style={styles.greeting}>Stay Hydrated</Text>
        <Text style={styles.date}>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</Text>
        <View style={styles.ringContainer}>
          <ProgressRing
            current={unit === "ml" ? total : mlToFloz(total)}
            goal={unit === "ml" ? goal : mlToFloz(goal)}
            size={240} displayUnit={unitLabel(unit)} />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Add</Text>
          <QuickAddButtons presets={presets} unit={unit} onAdd={add} />
        </View>
        <View style={styles.section}>
          <CustomAmountInput unit={unit} onAdd={add} />
        </View>
        {nextReminder && (
          <View style={styles.nextReminderCard}>
            <Ionicons name="notifications-outline" size={18} color={colors.accentPrimary} />
            <Text style={styles.nextReminderText}>
              Next reminder{" "}
              <Text style={styles.nextReminderTime}>{nextReminder.time}</Text>
              {" "}{nextReminder.isToday ? "today" : nextReminder.date}
            </Text>
          </View>
        )}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Log</Text>
          <View style={styles.logCard}>
            <IntakeLog intakes={intakes} unit={unit} onDelete={remove} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  scrollContent: { padding: 24, paddingBottom: 40 },
  greeting: { fontSize: 28, fontWeight: "700", color: colors.textPrimary },
  date: { fontSize: 14, color: colors.textMuted, marginTop: 4, marginBottom: 24 },
  ringContainer: { alignItems: "center", marginBottom: 32 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 },
  logCard: { backgroundColor: colors.bgSecondary, borderRadius: 16, padding: 12 },
  nextReminderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.bgSecondary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    borderLeftWidth: 3,
    borderLeftColor: colors.accentPrimary,
  },
  nextReminderText: { fontSize: 14, color: colors.textSecondary },
  nextReminderTime: { fontWeight: "700", color: colors.accentPrimary },
});
