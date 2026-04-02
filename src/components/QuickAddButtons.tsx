import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors } from "../theme/colors";
import { displayAmountShort, unitLabel } from "../utils/units";
import type { QuickAddPreset, UnitPreference } from "../types";

interface QuickAddButtonsProps {
  presets: QuickAddPreset[];
  unit: UnitPreference;
  onAdd: (amountMl: number) => void;
}

export function QuickAddButtons({ presets, unit, onAdd }: QuickAddButtonsProps) {
  return (
    <View style={styles.container}>
      {presets.map((preset) => (
        <Pressable key={preset.id} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={() => onAdd(preset.amountMl)}>
          <Text style={styles.amount}>+{displayAmountShort(preset.amountMl, unit)}</Text>
          <Text style={styles.unit}>{unitLabel(unit)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", gap: 10, justifyContent: "center" },
  button: { flex: 1, backgroundColor: colors.bgTertiary, borderRadius: 14, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  buttonPressed: { backgroundColor: colors.accentPrimary, borderColor: colors.accentPrimary },
  amount: { fontSize: 18, fontWeight: "700", color: colors.accentPrimary },
  unit: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});
