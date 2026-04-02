import { useState, useMemo } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { OnboardingStep } from "../../src/components/OnboardingStep";
import { ProgressRing } from "../../src/components/ProgressRing";
import { calculateDailyGoal } from "../../src/services/goal-calculator";
import { colors } from "../../src/theme/colors";
import type { ActivityLevel } from "../../src/types";

export default function GoalScreen() {
  const { gender, weight, activity } = useLocalSearchParams<{
    gender: string;
    weight: string;
    activity: string;
  }>();
  const recommended = useMemo(
    () => calculateDailyGoal(Number(weight), activity as ActivityLevel),
    [weight, activity]
  );
  const [customGoal, setCustomGoal] = useState("");
  const goal = customGoal ? Number(customGoal) : recommended;

  return (
    <OnboardingStep
      step={2}
      totalSteps={4}
      onBack={() => router.back()}
      title="Your Daily Goal"
      subtitle="Based on your profile, we recommend"
      onNext={() => {
        router.push({
          pathname: "/(onboarding)/reminders",
          params: { gender, weight, activity, goal: String(goal) },
        });
      }}
      nextDisabled={goal <= 0}
    >
      <View style={styles.center}>
        <ProgressRing current={0} goal={goal} size={200} />
        <View style={styles.recommendedBadge}>
          <Text style={styles.recommendedText}>Recommended: {recommended} ml</Text>
        </View>
        <Text style={styles.orText}>Or set your own goal:</Text>
        <TextInput
          style={styles.input}
          value={customGoal}
          onChangeText={setCustomGoal}
          keyboardType="numeric"
          placeholder={String(recommended)}
          placeholderTextColor={colors.textMuted}
        />
        <Text style={styles.unitText}>ml per day</Text>
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", paddingTop: 20 },
  recommendedBadge: {
    marginTop: 24,
    backgroundColor: colors.bgTertiary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  recommendedText: { fontSize: 15, fontWeight: "600", color: colors.accentPrimary },
  orText: { fontSize: 14, color: colors.textMuted, marginTop: 24, marginBottom: 12 },
  input: {
    backgroundColor: colors.bgTertiary,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
    width: 180,
  },
  unitText: { fontSize: 14, color: colors.textMuted, marginTop: 8 },
});
