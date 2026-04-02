import { useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { OnboardingStep } from "../../src/components/OnboardingStep";
import { colors } from "../../src/theme/colors";

const INTERVALS = [
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "1 hr", value: 60 },
  { label: "1.5 hr", value: 90 },
  { label: "2 hr", value: 120 },
  { label: "3 hr", value: 180 },
];

const TIMES = Array.from({ length: 24 }, (_, h) => {
  const hour = String(h).padStart(2, "0");
  return [`${hour}:00`, `${hour}:30`];
}).flat();

export default function RemindersScreen() {
  const params = useLocalSearchParams<{
    gender: string;
    weight: string;
    activity: string;
    goal: string;
  }>();
  const [wakeTime, setWakeTime] = useState("07:00");
  const [sleepTime, setSleepTime] = useState("22:00");
  const [interval, setInterval] = useState(60);

  return (
    <OnboardingStep
      step={3}
      totalSteps={4}
      onBack={() => router.back()}
      title="Reminders"
      subtitle="We'll remind you to drink water"
      onNext={() => {
        router.push({
          pathname: "/(onboarding)/dnd",
          params: { ...params, wakeTime, sleepTime, interval: String(interval) },
        });
      }}
    >
        <Text style={styles.label}>Wake Time</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          nestedScrollEnabled
          style={styles.timeScroll}
        >
          <View style={styles.timeRow}>
            {TIMES.filter((t) => {
              const h = parseInt(t);
              return h >= 5 && h <= 11;
            }).map((t) => (
              <Pressable
                key={`wake-${t}`}
                style={[styles.timeChip, wakeTime === t && styles.timeChipActive]}
                onPress={() => setWakeTime(t)}
              >
                <Text style={[styles.timeChipText, wakeTime === t && styles.timeChipTextActive]}>
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <Text style={styles.label}>Sleep Time</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          nestedScrollEnabled
          style={styles.timeScroll}
        >
          <View style={styles.timeRow}>
            {TIMES.filter((t) => {
              const h = parseInt(t);
              return h >= 20 || h <= 2;
            }).map((t) => (
              <Pressable
                key={`sleep-${t}`}
                style={[styles.timeChip, sleepTime === t && styles.timeChipActive]}
                onPress={() => setSleepTime(t)}
              >
                <Text style={[styles.timeChipText, sleepTime === t && styles.timeChipTextActive]}>
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <Text style={styles.label}>Reminder Interval</Text>
        <View style={styles.intervalGrid}>
          {INTERVALS.map((i) => (
            <Pressable
              key={i.value}
              style={[styles.intervalChip, interval === i.value && styles.intervalActive]}
              onPress={() => setInterval(i.value)}
            >
              <Text style={[styles.intervalText, interval === i.value && styles.intervalTextActive]}>
                {i.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.previewBox}>
          <Text style={styles.previewTitle}>Preview</Text>
          <Text style={styles.previewText}>
            You'll get reminders every {INTERVALS.find((i) => i.value === interval)?.label} between{" "}
            {wakeTime} and {sleepTime}
          </Text>
        </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 10,
    marginTop: 24,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  timeScroll: { marginHorizontal: -24, paddingHorizontal: 24 },
  timeRow: { flexDirection: "row", gap: 8 },
  timeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.bgTertiary,
  },
  timeChipActive: { backgroundColor: colors.accentPrimary },
  timeChipText: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
  timeChipTextActive: { color: colors.bgPrimary },
  intervalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  intervalChip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.bgTertiary,
  },
  intervalActive: { backgroundColor: colors.accentPrimary },
  intervalText: { fontSize: 15, fontWeight: "600", color: colors.textSecondary },
  intervalTextActive: { color: colors.bgPrimary },
  previewBox: {
    marginTop: 24,
    backgroundColor: colors.bgTertiary,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 3,
    borderLeftColor: colors.accentPrimary,
  },
  previewTitle: { fontSize: 13, fontWeight: "600", color: colors.accentPrimary, marginBottom: 4 },
  previewText: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
});
