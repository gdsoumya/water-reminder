import { useState } from "react";
import { View, TextInput, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import { unitLabel, flozToMl } from "../utils/units";
import type { UnitPreference } from "../types";

interface CustomAmountInputProps { unit: UnitPreference; onAdd: (amountMl: number) => void; }

export function CustomAmountInput({ unit, onAdd }: CustomAmountInputProps) {
  const [value, setValue] = useState("");

  const handleAdd = () => {
    const num = Number(value);
    if (num <= 0 || num > 5000) return;
    const ml = unit === "floz" ? flozToMl(num) : num;
    onAdd(ml);
    setValue("");
  };

  return (
    <View style={styles.container}>
      <TextInput style={styles.input} value={value} onChangeText={setValue} keyboardType="numeric"
        placeholder={`Custom ${unitLabel(unit)}`} placeholderTextColor={colors.textMuted} onSubmitEditing={handleAdd} />
      <Pressable style={[styles.addButton, !value && styles.addButtonDisabled]} onPress={handleAdd} disabled={!value}>
        <Ionicons name="add" size={24} color={colors.bgPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", gap: 10, alignItems: "center" },
  input: { flex: 1, backgroundColor: colors.bgTertiary, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: colors.textPrimary, borderWidth: 1, borderColor: colors.border },
  addButton: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.accentPrimary, alignItems: "center", justifyContent: "center" },
  addButtonDisabled: { opacity: 0.4 },
});
