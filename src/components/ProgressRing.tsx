import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors } from "../theme/colors";

interface ProgressRingProps {
  current: number;
  goal: number;
  size?: number;
  strokeWidth?: number;
  displayUnit?: string;
}

export function ProgressRing({ current, goal, size = 220, strokeWidth = 14, displayUnit = "ml" }: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = goal > 0 ? Math.min(current / goal, 1) : 0;
  const strokeDashoffset = circumference * (1 - progress);
  const percentage = Math.round(progress * 100);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.bgTertiary} strokeWidth={strokeWidth} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={radius}
          stroke={progress >= 1 ? colors.success : colors.accentPrimary}
          strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset} strokeLinecap="round"
          rotation="-90" origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.textContainer}>
        <Text style={styles.percentage}>{percentage}%</Text>
        <Text style={styles.amount}>{current} / {goal}</Text>
        <Text style={styles.unit}>{displayUnit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  svg: { position: "absolute" },
  textContainer: { alignItems: "center" },
  percentage: { fontSize: 40, fontWeight: "700", color: colors.textPrimary },
  amount: { fontSize: 16, fontWeight: "500", color: colors.textSecondary, marginTop: 4 },
  unit: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
