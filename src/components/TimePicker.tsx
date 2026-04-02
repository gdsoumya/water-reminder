import { useState, useEffect } from "react";
import { View, Text, Pressable, Modal, ScrollView, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

interface TimePickerProps { value: string; onChange: (time: string) => void; label: string; }
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

export function TimePicker({ value, onChange, label }: TimePickerProps) {
  const [visible, setVisible] = useState(false);
  const [hour, setHour] = useState(value.split(":")[0]);
  const [minute, setMinute] = useState(value.split(":")[1]);

  useEffect(() => {
    setHour(value.split(":")[0]);
    setMinute(value.split(":")[1]);
  }, [value]);

  const confirm = () => { onChange(`${hour}:${minute}`); setVisible(false); };

  return (
    <>
      <Pressable style={styles.trigger} onPress={() => setVisible(true)}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </Pressable>
      <Modal visible={visible} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => setVisible(false)}>
          <View style={styles.modal} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Select Time</Text>
            <View style={styles.pickerRow}>
              <ScrollView style={styles.pickerColumn}>
                {HOURS.map((h) => (
                  <Pressable key={h} style={[styles.pickerItem, hour === h && styles.pickerItemActive]} onPress={() => setHour(h)}>
                    <Text style={[styles.pickerItemText, hour === h && styles.pickerItemTextActive]}>{h}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={styles.pickerSeparator}>:</Text>
              <ScrollView style={styles.pickerColumn}>
                {MINUTES.map((m) => (
                  <Pressable key={m} style={[styles.pickerItem, minute === m && styles.pickerItemActive]} onPress={() => setMinute(m)}>
                    <Text style={[styles.pickerItemText, minute === m && styles.pickerItemTextActive]}>{m}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <Pressable style={styles.confirmButton} onPress={confirm}>
              <Text style={styles.confirmText}>Confirm</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.bgTertiary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  label: { fontSize: 15, color: colors.textPrimary },
  value: { fontSize: 16, fontWeight: "600", color: colors.accentPrimary },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  modal: { backgroundColor: colors.bgSecondary, borderRadius: 20, padding: 24, width: 280 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary, textAlign: "center", marginBottom: 16 },
  pickerRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", height: 200 },
  pickerColumn: { width: 80, maxHeight: 200 },
  pickerSeparator: { fontSize: 24, fontWeight: "700", color: colors.textPrimary, marginHorizontal: 8 },
  pickerItem: { paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  pickerItemActive: { backgroundColor: colors.accentPrimary },
  pickerItemText: { fontSize: 18, color: colors.textSecondary },
  pickerItemTextActive: { color: colors.bgPrimary, fontWeight: "700" },
  confirmButton: { backgroundColor: colors.accentPrimary, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 16 },
  confirmText: { fontSize: 16, fontWeight: "700", color: colors.bgPrimary },
});
