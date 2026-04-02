import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { OnboardingStep } from "../../src/components/OnboardingStep";
import { colors } from "../../src/theme/colors";
import type { Gender, ActivityLevel } from "../../src/types";

const GENDERS: { label: string; value: Gender }[] = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
  { label: "Other", value: "other" },
];

const ACTIVITIES: { label: string; value: ActivityLevel; desc: string }[] = [
  { label: "Sedentary", value: "sedentary", desc: "Little or no exercise" },
  { label: "Light", value: "light", desc: "Light exercise 1-3 days/week" },
  { label: "Moderate", value: "moderate", desc: "Moderate exercise 3-5 days/week" },
  { label: "Active", value: "active", desc: "Hard exercise 6-7 days/week" },
];

export default function WelcomeScreen() {
  const [gender, setGender] = useState<Gender | null>(null);
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState<ActivityLevel | null>(null);
  const isValid = gender && weight && Number(weight) > 0 && activity;

  return (
    <OnboardingStep
      step={1}
      totalSteps={4}
      title="About You"
      subtitle="Help us calculate your daily water goal"
      onNext={() => {
        router.push({
          pathname: "/(onboarding)/goal",
          params: { gender, weight, activity },
        });
      }}
      nextDisabled={!isValid}
    >
      <Text style={styles.label}>Gender</Text>
      <View style={styles.optionRow}>
        {GENDERS.map((g) => (
          <Pressable
            key={g.value}
            style={[styles.option, gender === g.value && styles.optionActive]}
            onPress={() => setGender(g.value)}
          >
            <Text style={[styles.optionText, gender === g.value && styles.optionTextActive]}>
              {g.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Weight (kg)</Text>
      <TextInput
        style={styles.input}
        value={weight}
        onChangeText={setWeight}
        keyboardType="numeric"
        placeholder="70"
        placeholderTextColor={colors.textMuted}
      />
      <Text style={styles.label}>Activity Level</Text>
      <View style={styles.activityList}>
        {ACTIVITIES.map((a) => (
          <Pressable
            key={a.value}
            style={[styles.activityOption, activity === a.value && styles.activityActive]}
            onPress={() => setActivity(a.value)}
          >
            <Text style={[styles.activityLabel, activity === a.value && styles.activityLabelActive]}>
              {a.label}
            </Text>
            <Text style={styles.activityDesc}>{a.desc}</Text>
          </Pressable>
        ))}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 20,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  optionRow: { flexDirection: "row", gap: 10 },
  option: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.bgTertiary,
    alignItems: "center",
  },
  optionActive: { backgroundColor: colors.accentPrimary },
  optionText: { fontSize: 15, fontWeight: "600", color: colors.textSecondary },
  optionTextActive: { color: colors.bgPrimary },
  input: {
    backgroundColor: colors.bgTertiary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.textPrimary,
  },
  activityList: { gap: 8 },
  activityOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.bgTertiary,
  },
  activityActive: { backgroundColor: colors.accentPrimary },
  activityLabel: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
  activityLabelActive: { color: colors.bgPrimary },
  activityDesc: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
