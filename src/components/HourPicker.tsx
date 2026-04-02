import { View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

const SNOOZE_OPTIONS = [1, 2, 4, 6, 8, 12, 24];

interface HourPickerProps { visible: boolean; onSelect: (hours: number) => void; onClose: () => void; defaultValue?: number; }

export function HourPicker({ visible, onSelect, onClose, defaultValue = 12 }: HourPickerProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={styles.modal} onStartShouldSetResponder={() => true}>
          <Text style={styles.title}>Snooze DND Bypass</Text>
          <Text style={styles.subtitle}>Pause DND bypass for how many hours?</Text>
          <View style={styles.optionsGrid}>
            {SNOOZE_OPTIONS.map((h) => (
              <Pressable key={h} style={[styles.option, h === defaultValue && styles.optionDefault]} onPress={() => onSelect(h)}>
                <Text style={[styles.optionText, h === defaultValue && styles.optionTextDefault]}>{h}h</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  modal: { backgroundColor: colors.bgSecondary, borderRadius: 20, padding: 24, width: 300 },
  title: { fontSize: 18, fontWeight: "700", color: colors.textPrimary, textAlign: "center" },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: "center", marginTop: 8, marginBottom: 20 },
  optionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center" },
  option: { paddingHorizontal: 20, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.bgTertiary, minWidth: 70, alignItems: "center" },
  optionDefault: { borderWidth: 2, borderColor: colors.accentPrimary },
  optionText: { fontSize: 16, fontWeight: "600", color: colors.textSecondary },
  optionTextDefault: { color: colors.accentPrimary },
});
