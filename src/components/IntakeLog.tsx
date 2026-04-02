import { View, Text, Pressable, StyleSheet, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import { displayAmount } from "../utils/units";
import type { WaterIntake, UnitPreference } from "../types";

interface IntakeLogProps { intakes: WaterIntake[]; unit: UnitPreference; onDelete: (id: number) => void; }

function formatTime(timestamp: string): string {
  // All timestamps are stored as UTC — append Z so JS parses as UTC
  const normalized = timestamp.replace(" ", "T") + (timestamp.includes("Z") ? "" : "Z");
  const date = new Date(normalized);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function IntakeLog({ intakes, unit, onDelete }: IntakeLogProps) {
  if (intakes.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="water-outline" size={40} color={colors.textMuted} />
        <Text style={styles.emptyText}>No water logged yet today</Text>
        <Text style={styles.emptySubtext}>Tap a quick-add button to start</Text>
      </View>
    );
  }
  return (
    <FlatList data={intakes} keyExtractor={(item) => String(item.id)} scrollEnabled={false}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={styles.timeContainer}>
            <Ionicons name="time-outline" size={16} color={colors.textMuted} />
            <Text style={styles.time}>{formatTime(item.timestamp)}</Text>
          </View>
          <Text style={styles.amount}>{displayAmount(item.amountMl, unit)}</Text>
          <Pressable style={styles.deleteButton} onPress={() => onDelete(item.id)} hitSlop={8}>
            <Ionicons name="close-circle" size={20} color={colors.error} />
          </Pressable>
        </View>
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  emptyContainer: { alignItems: "center", paddingVertical: 32 },
  emptyText: { fontSize: 16, fontWeight: "600", color: colors.textMuted, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 4 },
  timeContainer: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  time: { fontSize: 14, color: colors.textMuted },
  amount: { fontSize: 16, fontWeight: "600", color: colors.textPrimary },
  deleteButton: { marginLeft: 12 },
  separator: { height: 1, backgroundColor: colors.separator },
});
