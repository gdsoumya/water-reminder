import { View, Text, Pressable, StyleSheet, Dimensions } from "react-native";
import { colors } from "../theme/colors";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface BarChartProps {
  data: { label: string; value: number; key: string }[];
  goalLine?: number;
  avgLine?: number;
  maxValue?: number;
  unit: string;
  onBarPress?: (key: string) => void;
  height?: number;
}

export function BarChart({ data, goalLine, avgLine, maxValue: maxOverride, unit, onBarPress, height = 200 }: BarChartProps) {
  const maxDataValue = Math.max(...data.map((d) => d.value), 1);
  const maxValue = maxOverride ?? Math.max(maxDataValue, goalLine ?? 0) * 1.15;
  const barWidth = Math.max(8, Math.min(32, (SCREEN_WIDTH - 80) / data.length - 4));

  return (
    <View style={[styles.container, { height: height + 40 }]}>
      <View style={[styles.chartArea, { height }]}>
        {goalLine !== undefined && goalLine > 0 && (
          <View style={[styles.horizontalLine, { bottom: (goalLine / maxValue) * height, borderColor: colors.chartGoalLine }]}>
            <Text style={[styles.lineLabel, { color: colors.chartGoalLine }]}>Goal</Text>
          </View>
        )}
        {avgLine !== undefined && avgLine > 0 && (
          <View style={[styles.horizontalLine, { bottom: (avgLine / maxValue) * height, borderColor: colors.chartAvgLine }]}>
            <Text style={[styles.lineLabel, { color: colors.chartAvgLine }]}>Avg</Text>
          </View>
        )}
        <View style={styles.barsContainer}>
          {data.map((item) => {
            const barHeight = Math.max(2, (item.value / maxValue) * height);
            const metGoal = goalLine ? item.value >= goalLine : false;
            return (
              <Pressable key={item.key} style={styles.barColumn} onPress={() => onBarPress?.(item.key)}>
                <View style={[styles.bar, { height: barHeight, width: barWidth, backgroundColor: metGoal ? colors.success : colors.chartBar, borderRadius: barWidth / 4 }]} />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.labelsRow}>
        {data.map((item) => (
          <View key={item.key} style={styles.labelColumn}>
            <Text style={styles.barLabel} numberOfLines={1}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%" },
  chartArea: { position: "relative", justifyContent: "flex-end" },
  horizontalLine: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed", zIndex: 1 },
  lineLabel: { position: "absolute", right: 0, top: -14, fontSize: 10, fontWeight: "600" },
  barsContainer: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", flex: 1, paddingHorizontal: 4 },
  barColumn: { alignItems: "center", flex: 1 },
  bar: { minHeight: 2 },
  labelsRow: { flexDirection: "row", justifyContent: "space-around", paddingTop: 8, paddingHorizontal: 4 },
  labelColumn: { flex: 1, alignItems: "center" },
  barLabel: { fontSize: 10, color: colors.textMuted, textAlign: "center" },
});
