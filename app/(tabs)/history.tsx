import { useState, useEffect } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import { useProfile } from "../../src/hooks/useProfile";
import { getDailyTotals, getMonthlyTotals, getHourlyBreakdown, getStreakDays, getGoalCompletionRate } from "../../src/db/intake-repository";
import { BarChart } from "../../src/components/BarChart";
import { unitLabel, localDateStr, mlToFloz } from "../../src/utils/units";
import { colors } from "../../src/theme/colors";
import type { UnitPreference } from "../../src/types";

type Period = "daily" | "weekly" | "monthly" | "yearly";
const PERIOD_TABS: { label: string; value: Period }[] = [
  { label: "Daily", value: "daily" }, { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" }, { label: "Yearly", value: "yearly" },
];

function toDisplayVal(ml: number, unit: UnitPreference): number {
  return unit === "floz" ? mlToFloz(ml) : ml;
}

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const [period, setPeriod] = useState<Period>("weekly");
  const [chartData, setChartData] = useState<{ label: string; value: number; key: string }[]>([]);
  const [streak, setStreak] = useState(0);
  const [completionRate, setCompletionRate] = useState(0);
  const [avgIntake, setAvgIntake] = useState(0);

  const unit = profile?.unitPreference ?? "ml";
  const goalMl = profile?.dailyGoalMl ?? 2000;
  const goalDisplay = toDisplayVal(goalMl, unit);

  useEffect(() => {
    if (!profile) return;
    const loadData = async () => {
      const today = new Date();
      let data: { label: string; value: number; key: string }[] = [];

      if (period === "daily") {
        const dateStr = localDateStr(today);
        const hourly = await getHourlyBreakdown(db, dateStr);
        data = Array.from({ length: 24 }, (_, h) => {
          const found = hourly.find((r) => r.hour === h);
          return { label: h % 3 === 0 ? `${h}` : "", value: toDisplayVal(found?.total ?? 0, unit), key: String(h) };
        });
      } else if (period === "weekly") {
        const start = new Date(today); start.setDate(start.getDate() - 6);
        const startStr = localDateStr(start);
        const endStr = localDateStr(today);
        const daily = await getDailyTotals(db, startStr, endStr);
        data = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(start); d.setDate(d.getDate() + i);
          const dateStr = localDateStr(d);
          const found = daily.find((r) => r.date === dateStr);
          return { label: d.toLocaleDateString(undefined, { weekday: "short" }), value: toDisplayVal(found?.total ?? 0, unit), key: dateStr };
        });
      } else if (period === "monthly") {
        const year = today.getFullYear(); const month = today.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startStr = `${year}-${String(month + 1).padStart(2, "0")}-01`;
        const endStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;
        const daily = await getDailyTotals(db, startStr, endStr);
        data = Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const found = daily.find((r) => r.date === dateStr);
          return { label: day % 5 === 1 ? String(day) : "", value: toDisplayVal(found?.total ?? 0, unit), key: dateStr };
        });
      } else {
        const year = today.getFullYear();
        const monthly = await getMonthlyTotals(db, year);
        const monthNames = ["J","F","M","A","M","J","J","A","S","O","N","D"];
        data = Array.from({ length: 12 }, (_, i) => {
          const found = monthly.find((r) => r.month === i + 1);
          const totalDaysInMonth = new Date(year, i + 1, 0).getDate();
          const isCurrentMonth = i === today.getMonth() && year === today.getFullYear();
          const daysElapsed = isCurrentMonth ? today.getDate() : totalDaysInMonth;
          const avgPerDay = found ? found.total / daysElapsed : 0;
          return { label: monthNames[i], value: toDisplayVal(Math.round(avgPerDay), unit), key: String(i + 1) };
        });
      }
      setChartData(data);
      const [s, cr] = await Promise.all([getStreakDays(db, goalMl), getGoalCompletionRate(db, goalMl, 30)]);
      setStreak(s); setCompletionRate(cr);
      const totalValues = data.reduce((sum, d) => sum + d.value, 0);
      const nonZeroDays = data.filter((d) => d.value > 0).length;
      setAvgIntake(nonZeroDays > 0 ? Math.round(totalValues / nonZeroDays) : 0);
    };
    loadData();
  }, [db, profile, period, unit, goalMl]);

  if (!profile) return null;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>History</Text>
        <View style={styles.tabsRow}>
          {PERIOD_TABS.map((tab) => (
            <Pressable key={tab.value} style={[styles.tab, period === tab.value && styles.tabActive]} onPress={() => setPeriod(tab.value)}>
              <Text style={[styles.tabText, period === tab.value && styles.tabTextActive]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.chartCard}>
          <BarChart data={chartData} goalLine={period !== "daily" && period !== "yearly" ? goalDisplay : undefined}
            avgLine={period !== "daily" && avgIntake > 0 ? avgIntake : undefined} unit={unitLabel(unit)} />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{avgIntake}</Text>
            <Text style={styles.statLabel}>Avg {unitLabel(unit)}/day</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{completionRate}%</Text>
            <Text style={styles.statLabel}>Goal Rate (30d)</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: colors.success }]}>{streak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  scrollContent: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "700", color: colors.textPrimary, marginBottom: 20 },
  tabsRow: { flexDirection: "row", backgroundColor: colors.bgSecondary, borderRadius: 12, padding: 4, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabActive: { backgroundColor: colors.accentPrimary },
  tabText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  tabTextActive: { color: colors.bgPrimary },
  chartCard: { backgroundColor: colors.bgSecondary, borderRadius: 16, padding: 16, marginBottom: 20 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, backgroundColor: colors.bgSecondary, borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.accentPrimary },
  statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4, textAlign: "center" },
});
