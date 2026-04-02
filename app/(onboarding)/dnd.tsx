import { useState } from "react";
import { View, Text, Switch, StyleSheet, Platform } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { OnboardingStep } from "../../src/components/OnboardingStep";
import { useSQLiteContext } from "expo-sqlite";
import { upsertProfile } from "../../src/db/profile-repository";
import { updateReminderSchedule } from "../../src/db/reminder-repository";
import { updateDndBypass } from "../../src/db/settings-repository";
import { isDndAccessGranted, openDndPolicySettings } from "../../src/services/dnd-bypass";
import { scheduleReminders } from "../../src/services/notification-service";
import { colors } from "../../src/theme/colors";
import type { Gender, ActivityLevel } from "../../src/types";

export default function DndScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{
    gender: string;
    weight: string;
    activity: string;
    goal: string;
    wakeTime: string;
    sleepTime: string;
    interval: string;
  }>();
  const [dndEnabled, setDndEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  const finishOnboarding = async () => {
    setSaving(true);
    try {
      await upsertProfile(db, {
        gender: params.gender as Gender,
        weightKg: Number(params.weight),
        activityLevel: params.activity as ActivityLevel,
        dailyGoalMl: Number(params.goal),
      });
      await updateReminderSchedule(db, {
        enabled: true,
        intervalEnabled: true,
        wakeTime: params.wakeTime,
        sleepTime: params.sleepTime,
        intervalMinutes: Number(params.interval),
      });
      if (dndEnabled && Platform.OS === "android") {
        await updateDndBypass(db, true);
        const granted = await isDndAccessGranted();
        if (!granted) {
          openDndPolicySettings();
        }
      }
      await scheduleReminders(db);
    } catch {
      // Continue to tabs even if setup partially fails — app will retry on next open
    }
    router.replace("/(tabs)");
  };

  return (
    <OnboardingStep
      step={4}
      totalSteps={4}
      onBack={() => router.back()}
      title="Stay on Track"
      subtitle="Never miss a reminder, even in Do Not Disturb"
      onNext={finishOnboarding}
      onSkip={finishOnboarding}
      nextLabel={saving ? "Setting up..." : "Get Started"}
      nextDisabled={saving}
    >
      <View style={styles.center}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>🔔</Text>
        </View>
        <Text style={styles.description}>
          Enable this to receive water reminders even when your phone is on Do Not Disturb or Silent
          mode. You can snooze this anytime.
        </Text>
        {Platform.OS === "android" ? (
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Force notifications in DND</Text>
            <Switch
              value={dndEnabled}
              onValueChange={setDndEnabled}
              trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
              thumbColor={colors.textPrimary}
            />
          </View>
        ) : (
          <View style={styles.iosNote}>
            <Text style={styles.iosNoteText}>
              DND bypass is available on Android only. You can still receive regular notifications on
              iOS.
            </Text>
          </View>
        )}
        {dndEnabled && (
          <View style={styles.permissionNote}>
            <Text style={styles.permissionNoteText}>
              You'll be asked to grant notification policy access on the next screen. This is
              required by Android to bypass DND.
            </Text>
          </View>
        )}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", paddingTop: 32 },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.bgTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  icon: { fontSize: 48 },
  description: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
    paddingHorizontal: 12,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.bgTertiary,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    width: "100%",
  },
  toggleLabel: { fontSize: 16, fontWeight: "600", color: colors.textPrimary },
  iosNote: { backgroundColor: colors.bgTertiary, borderRadius: 12, padding: 16, width: "100%" },
  iosNoteText: { fontSize: 14, color: colors.textMuted, textAlign: "center", lineHeight: 20 },
  permissionNote: {
    marginTop: 16,
    backgroundColor: colors.bgTertiary,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    width: "100%",
  },
  permissionNoteText: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
});
