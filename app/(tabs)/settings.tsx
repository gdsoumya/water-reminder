import { useState, useEffect, useCallback } from "react";
import { View, Text, Switch, Pressable, ScrollView, TextInput, StyleSheet, Platform, Modal, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import { useProfile } from "../../src/hooks/useProfile";
import { upsertProfile, updateUnitPreference } from "../../src/db/profile-repository";
import { getReminderSchedule, updateReminderSchedule, getCustomReminders, addCustomReminder, toggleCustomReminder, deleteCustomReminder } from "../../src/db/reminder-repository";
import { getDndSettings, updateDndBypass, setDndSnooze, clearDndSnooze, isDndSnoozed, getNotificationSettings, updateNotificationSound, updateQuickAddAmount } from "../../src/db/settings-repository";
import { getPresets, addPreset, deletePreset } from "../../src/db/preset-repository";
import { calculateDailyGoal } from "../../src/services/goal-calculator";
import { mlToFloz } from "../../src/utils/units";
import { scheduleReminders } from "../../src/services/notification-service";
import { isDndAccessGranted, openDndPolicySettings } from "../../src/services/dnd-bypass";
import { openRingtonePicker } from "../../src/services/sound-picker";
import { TimePicker } from "../../src/components/TimePicker";
import { HourPicker } from "../../src/components/HourPicker";
import { SoundPicker } from "../../src/components/SoundPicker";
import { colors } from "../../src/theme/colors";
import type { ReminderSchedule, CustomReminder, DndSettings, NotificationSettings, QuickAddPreset, UnitPreference } from "../../src/types";

const INTERVAL_OPTIONS = [15, 30, 45, 60, 90, 120];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { profile, refresh: refreshProfile } = useProfile();

  // Reminder state
  const [schedule, setSchedule] = useState<ReminderSchedule | null>(null);
  const [customReminders, setCustomReminders] = useState<CustomReminder[]>([]);

  // DND state
  const [dndSettings, setDndSettings] = useState<DndSettings | null>(null);
  const [dndSnoozed, setDndSnoozed] = useState(false);
  const [showHourPicker, setShowHourPicker] = useState(false);

  // Notification sound state
  const [notifSettings, setNotifSettings] = useState<NotificationSettings | null>(null);

  // Presets state
  const [presets, setPresets] = useState<QuickAddPreset[]>([]);
  const [newPresetValue, setNewPresetValue] = useState("");

  // Goal editor modal state
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalInputValue, setGoalInputValue] = useState("");

  // Add custom reminder modal state
  const [showAddReminderModal, setShowAddReminderModal] = useState(false);
  const [newReminderTime, setNewReminderTime] = useState("08:00");

  const loadAll = useCallback(async () => {
    const [sched, customs, dnd, snoozed, notif, presetList] = await Promise.all([
      getReminderSchedule(db),
      getCustomReminders(db),
      getDndSettings(db),
      isDndSnoozed(db),
      getNotificationSettings(db),
      getPresets(db),
    ]);
    setSchedule(sched);
    setCustomReminders(customs);
    setDndSettings(dnd);
    setDndSnoozed(snoozed);
    setNotifSettings(notif);
    setPresets(presetList);
  }, [db]);

  useEffect(() => { loadAll(); }, [loadAll]);

  if (!profile || !schedule || !dndSettings || !notifSettings) return null;

  // --- Personal Info Handlers ---
  const handleUnitToggle = async () => {
    const newUnit: UnitPreference = profile.unitPreference === "ml" ? "floz" : "ml";
    await updateUnitPreference(db, newUnit);
    await refreshProfile();
  };

  const openGoalModal = () => {
    setGoalInputValue(String(profile.dailyGoalMl));
    setShowGoalModal(true);
  };

  const handleSaveGoal = async () => {
    const parsed = parseInt(goalInputValue, 10);
    if (!isNaN(parsed) && parsed >= 500 && parsed <= 10000) {
      await upsertProfile(db, {
        gender: profile.gender,
        weightKg: profile.weightKg,
        activityLevel: profile.activityLevel,
        dailyGoalMl: parsed,
      });
      await refreshProfile();
    }
    setShowGoalModal(false);
  };

  const handleAutoCalculateGoal = async () => {
    const auto = calculateDailyGoal(profile.weightKg, profile.activityLevel);
    await upsertProfile(db, {
      gender: profile.gender,
      weightKg: profile.weightKg,
      activityLevel: profile.activityLevel,
      dailyGoalMl: auto,
    });
    await refreshProfile();
  };

  // --- Reminder Handlers ---
  const handleToggleReminders = async (val: boolean) => {
    await updateReminderSchedule(db, { enabled: val });
    await scheduleReminders(db);
    await loadAll();
  };

  const handleIntervalChange = async (minutes: number) => {
    await updateReminderSchedule(db, { intervalMinutes: minutes });
    await scheduleReminders(db);
    await loadAll();
  };

  const handleWakeTimeChange = async (time: string) => {
    await updateReminderSchedule(db, { wakeTime: time });
    await scheduleReminders(db);
    await loadAll();
  };

  const handleSleepTimeChange = async (time: string) => {
    await updateReminderSchedule(db, { sleepTime: time });
    await scheduleReminders(db);
    await loadAll();
  };

  const handleAddCustomReminder = async () => {
    await addCustomReminder(db, newReminderTime);
    setShowAddReminderModal(false);
    setNewReminderTime("08:00");
    await scheduleReminders(db);
    await loadAll();
  };

  const handleToggleCustomReminder = async (id: number, enabled: boolean) => {
    await toggleCustomReminder(db, id, enabled);
    await scheduleReminders(db);
    await loadAll();
  };

  const handleDeleteCustomReminder = async (id: number) => {
    await deleteCustomReminder(db, id);
    await scheduleReminders(db);
    await loadAll();
  };

  // --- DND Handlers ---
  const handleDndBypassToggle = async (val: boolean) => {
    await updateDndBypass(db, val);
    if (val) {
      const granted = await isDndAccessGranted();
      if (!granted) {
        openDndPolicySettings();
      }
    }
    await scheduleReminders(db);
    await loadAll();
  };

  const handleDndSnooze = async (hours: number) => {
    await setDndSnooze(db, hours);
    setShowHourPicker(false);
    await scheduleReminders(db);
    await loadAll();
  };

  const handleClearDndSnooze = async () => {
    await clearDndSnooze(db);
    await scheduleReminders(db);
    await loadAll();
  };

  // --- Sound Handlers ---
  const handleSelectBundledSound = async (uri: string) => {
    await updateNotificationSound(db, "bundled", uri);
    await loadAll();
  };

  const handleSelectSystemSound = async () => {
    const result = await openRingtonePicker();
    if (result) {
      await updateNotificationSound(db, "system", result.uri);
      await loadAll();
    }
  };

  // --- Preset Handlers ---
  const handleAddPreset = async () => {
    const val = parseInt(newPresetValue, 10);
    if (!isNaN(val) && val > 0 && val <= 2000) {
      await addPreset(db, val);
      setNewPresetValue("");
      await loadAll();
    }
  };

  const handleDeletePreset = async (id: number) => {
    await deletePreset(db, id);
    await loadAll();
  };

  const displayGoal = profile.unitPreference === "ml"
    ? `${profile.dailyGoalMl} ml`
    : `${mlToFloz(profile.dailyGoalMl)} fl oz`;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>Settings</Text>

        {/* ── Personal Info ── */}
        <Text style={styles.sectionHeader}>Personal Info</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Gender</Text>
            <Text style={styles.infoValue}>{profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1)}</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Weight</Text>
            <Text style={styles.infoValue}>{profile.weightKg} kg</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Activity Level</Text>
            <Text style={styles.infoValue}>{profile.activityLevel.charAt(0).toUpperCase() + profile.activityLevel.slice(1)}</Text>
          </View>
        </View>

        {/* ── Daily Goal ── */}
        <Text style={styles.sectionHeader}>Daily Goal</Text>
        <View style={styles.card}>
          <Pressable style={styles.goalRow} onPress={openGoalModal}>
            <View>
              <Text style={styles.infoLabel}>Daily Goal</Text>
              <Text style={styles.goalValue}>{displayGoal}</Text>
            </View>
            <Ionicons name="pencil" size={18} color={colors.accentPrimary} />
          </Pressable>
          <View style={styles.separator} />
          <Pressable style={styles.autoCalcButton} onPress={handleAutoCalculateGoal}>
            <Ionicons name="calculator-outline" size={16} color={colors.accentPrimary} />
            <Text style={styles.autoCalcText}>Auto-calculate from profile</Text>
          </Pressable>
        </View>

        {/* ── Units ── */}
        <Text style={styles.sectionHeader}>Units</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>Use fl oz</Text>
              <Text style={styles.switchSubLabel}>Switch between ml and fl oz</Text>
            </View>
            <Switch
              value={profile.unitPreference === "floz"}
              onValueChange={handleUnitToggle}
              trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
              thumbColor={colors.textPrimary}
            />
          </View>
        </View>

        {/* ── Reminders ── */}
        <Text style={styles.sectionHeader}>Reminders</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Enable Reminders</Text>
            <Switch
              value={schedule.enabled}
              onValueChange={handleToggleReminders}
              trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
              thumbColor={colors.textPrimary}
            />
          </View>

          {schedule.enabled && (
            <>
              <View style={styles.separator} />

              {/* Wake / Sleep times */}
              <TimePicker label="Wake Time" value={schedule.wakeTime} onChange={handleWakeTimeChange} />
              <View style={{ height: 8 }} />
              <TimePicker label="Sleep Time" value={schedule.sleepTime} onChange={handleSleepTimeChange} />

              {/* Interval section */}
              <View style={styles.separator} />
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Interval Reminders</Text>
                <Switch
                  value={schedule.intervalEnabled}
                  onValueChange={async (val) => {
                    await updateReminderSchedule(db, { intervalEnabled: val });
                    await scheduleReminders(db);
                    await loadAll();
                  }}
                  trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
                  thumbColor={colors.textPrimary}
                />
              </View>
              {schedule.intervalEnabled && (
                <View style={styles.intervalGrid}>
                  {INTERVAL_OPTIONS.map((min) => (
                    <Pressable
                      key={min}
                      style={[styles.intervalOption, schedule.intervalMinutes === min && styles.intervalOptionActive]}
                      onPress={() => handleIntervalChange(min)}
                    >
                      <Text style={[styles.intervalOptionText, schedule.intervalMinutes === min && styles.intervalOptionTextActive]}>
                        {min < 60 ? `${min}m` : `${min / 60}h`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Custom times section */}
              <View style={styles.separator} />
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Custom Times</Text>
                <Switch
                  value={schedule.customEnabled}
                  onValueChange={async (val) => {
                    await updateReminderSchedule(db, { customEnabled: val });
                    await scheduleReminders(db);
                    await loadAll();
                  }}
                  trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
                  thumbColor={colors.textPrimary}
                />
              </View>
              {schedule.customEnabled && (
                <>
                  {customReminders.map((reminder) => (
                    <View key={reminder.id} style={styles.customReminderRow}>
                      <Switch
                        value={reminder.enabled}
                        onValueChange={(val) => handleToggleCustomReminder(reminder.id, val)}
                        trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
                        thumbColor={colors.textPrimary}
                      />
                      <Text style={styles.reminderTime}>{reminder.time}</Text>
                      <Pressable onPress={() => handleDeleteCustomReminder(reminder.id)}>
                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                      </Pressable>
                    </View>
                  ))}
                  <Pressable style={styles.addReminderButton} onPress={() => {
                    const now = new Date();
                    now.setMinutes(now.getMinutes() + 1);
                    const hh = String(now.getHours()).padStart(2, "0");
                    const mm = String(now.getMinutes()).padStart(2, "0");
                    setNewReminderTime(`${hh}:${mm}`);
                    setShowAddReminderModal(true);
                  }}>
                    <Ionicons name="add-circle-outline" size={18} color={colors.accentPrimary} />
                    <Text style={styles.addReminderText}>Add Time</Text>
                  </Pressable>
                </>
              )}
            </>
          )}
        </View>

        {/* ── Notification Quick-Add Amount ── */}
        <Text style={styles.sectionHeader}>Notification Quick-Add</Text>
        <View style={styles.card}>
          <Text style={styles.switchSubLabel}>Amount added when tapping "Drink" on notifications</Text>
          <View style={styles.intervalGrid}>
            {[100, 150, 200, 250, 300, 500].map((amt) => (
              <Pressable
                key={amt}
                style={[styles.intervalOption, notifSettings.quickAddMl === amt && styles.intervalOptionActive]}
                onPress={async () => {
                  await updateQuickAddAmount(db, amt);
                  await scheduleReminders(db);
                  await loadAll();
                }}
              >
                <Text style={[styles.intervalOptionText, notifSettings.quickAddMl === amt && styles.intervalOptionTextActive]}>
                  {amt}ml
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* ── Notification Sound ── */}
        <Text style={styles.sectionHeader}>Notification Sound</Text>
        <View style={styles.card}>
          <SoundPicker
            soundType={notifSettings.soundType}
            soundUri={notifSettings.soundUri}
            onSelectBundled={handleSelectBundledSound}
            onSelectSystem={handleSelectSystemSound}
          />
        </View>

        {/* ── DND Bypass (Android only) ── */}
        {Platform.OS === "android" && (
          <>
            <Text style={styles.sectionHeader}>Do Not Disturb</Text>
            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={styles.switchLabel}>Bypass DND</Text>
                  <Text style={styles.switchSubLabel}>Allow reminders to play even when DND is active</Text>
                </View>
                <Switch
                  value={dndSettings.bypassEnabled}
                  onValueChange={handleDndBypassToggle}
                  trackColor={{ false: colors.bgTertiary, true: colors.accentPrimary }}
                  thumbColor={colors.textPrimary}
                />
              </View>

              {dndSettings.bypassEnabled && (
                <>
                  <View style={styles.separator} />
                  {dndSnoozed ? (
                    <View style={styles.snoozeRow}>
                      <View>
                        <Text style={styles.switchLabel}>Snoozed</Text>
                        <Text style={styles.switchSubLabel}>DND bypass is temporarily paused</Text>
                      </View>
                      <Pressable style={styles.clearSnoozeButton} onPress={handleClearDndSnooze}>
                        <Text style={styles.clearSnoozeText}>Clear</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable style={styles.snoozeButton} onPress={() => setShowHourPicker(true)}>
                      <Ionicons name="moon-outline" size={16} color={colors.accentPrimary} />
                      <Text style={styles.snoozeButtonText}>Snooze bypass temporarily</Text>
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </>
        )}

        {/* ── Quick-Add Presets ── */}
        <Text style={styles.sectionHeader}>Quick-Add Presets</Text>
        <View style={styles.card}>
          {presets.map((preset) => (
            <View key={preset.id} style={styles.presetRow}>
              <Text style={styles.presetAmount}>{preset.amountMl} ml</Text>
              <Pressable onPress={() => handleDeletePreset(preset.id)}>
                <Ionicons name="trash-outline" size={18} color={colors.error} />
              </Pressable>
            </View>
          ))}
          {presets.length > 0 && <View style={styles.separator} />}
          <View style={styles.addPresetRow}>
            <TextInput
              style={styles.presetInput}
              value={newPresetValue}
              onChangeText={setNewPresetValue}
              placeholder="Amount (ml)"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              maxLength={4}
            />
            <Pressable style={styles.addPresetButton} onPress={handleAddPreset}>
              <Text style={styles.addPresetButtonText}>Add</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Goal Editor Modal ── */}
      <Modal visible={showGoalModal} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setShowGoalModal(false)}>
          <View style={styles.modalBox} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Edit Daily Goal</Text>
            <Text style={styles.modalSubtitle}>Enter your daily water goal in ml (500–10000)</Text>
            <TextInput
              style={styles.modalInput}
              value={goalInputValue}
              onChangeText={setGoalInputValue}
              keyboardType="numeric"
              maxLength={5}
              autoFocus
              selectTextOnFocus
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.modalButtons}>
              <Pressable style={styles.modalCancelButton} onPress={() => setShowGoalModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalConfirmButton} onPress={handleSaveGoal}>
                <Text style={styles.modalConfirmText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* ── Add Custom Reminder Modal ── */}
      <Modal visible={showAddReminderModal} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setShowAddReminderModal(false)}>
          <View style={styles.modalBox} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Add Reminder Time</Text>
            <Text style={styles.modalSubtitle}>Select a time for your reminder</Text>
            <View style={styles.reminderTimePickerWrapper}>
              <TimePicker
                label="Reminder Time"
                value={newReminderTime}
                onChange={setNewReminderTime}
              />
            </View>
            <View style={styles.modalButtons}>
              <Pressable style={styles.modalCancelButton} onPress={() => setShowAddReminderModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalConfirmButton} onPress={handleAddCustomReminder}>
                <Text style={styles.modalConfirmText}>Add</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* ── HourPicker for DND Snooze ── */}
      <HourPicker
        visible={showHourPicker}
        onSelect={handleDndSnooze}
        onClose={() => setShowHourPicker(false)}
        defaultValue={12}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  scrollContent: { padding: 24, paddingBottom: 40 },

  screenTitle: { fontSize: 28, fontWeight: "700", color: colors.textPrimary, marginBottom: 24 },

  sectionHeader: {
    fontSize: 12, fontWeight: "600", color: colors.textMuted,
    textTransform: "uppercase", letterSpacing: 1, marginBottom: 10, marginTop: 8,
  },

  card: {
    backgroundColor: colors.bgSecondary, borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16,
  },

  separator: { height: 1, backgroundColor: colors.separator, marginVertical: 12 },

  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4 },
  infoLabel: { fontSize: 15, color: colors.textSecondary },
  infoValue: { fontSize: 15, color: colors.textPrimary, fontWeight: "500" },

  goalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalValue: { fontSize: 22, fontWeight: "700", color: colors.accentPrimary, marginTop: 2 },

  autoCalcButton: { flexDirection: "row", alignItems: "center", gap: 8 },
  autoCalcText: { fontSize: 14, color: colors.accentPrimary },

  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  switchLabel: { fontSize: 15, color: colors.textPrimary, fontWeight: "500" },
  switchSubLabel: { fontSize: 13, color: colors.textMuted, marginTop: 2 },


  intervalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  intervalOption: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10,
    backgroundColor: colors.bgTertiary, minWidth: 56, alignItems: "center",
  },
  intervalOptionActive: { backgroundColor: colors.accentPrimary },
  intervalOptionText: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
  intervalOptionTextActive: { color: colors.bgPrimary },

  customReminderRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 8,
  },
  reminderTime: { flex: 1, fontSize: 16, color: colors.textPrimary, fontWeight: "500" },

  addReminderButton: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 8 },
  addReminderText: { fontSize: 14, color: colors.accentPrimary },

  snoozeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  snoozeButton: { flexDirection: "row", alignItems: "center", gap: 8 },
  snoozeButtonText: { fontSize: 14, color: colors.accentPrimary },
  clearSnoozeButton: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 8, backgroundColor: colors.bgTertiary,
  },
  clearSnoozeText: { fontSize: 14, color: colors.warning, fontWeight: "600" },

  presetRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 10,
  },
  presetAmount: { fontSize: 15, color: colors.textPrimary },

  addPresetRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  presetInput: {
    flex: 1, backgroundColor: colors.bgTertiary, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, color: colors.textPrimary,
  },
  addPresetButton: {
    backgroundColor: colors.accentPrimary, borderRadius: 10,
    paddingHorizontal: 20, paddingVertical: 10,
  },
  addPresetButtonText: { fontSize: 15, fontWeight: "700", color: colors.bgPrimary },

  // Modals
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center", alignItems: "center",
  },
  modalBox: {
    backgroundColor: colors.bgSecondary, borderRadius: 20,
    padding: 24, width: 320,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary, marginBottom: 6 },
  modalSubtitle: { fontSize: 13, color: colors.textMuted, marginBottom: 16 },
  modalInput: {
    backgroundColor: colors.bgTertiary, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 20, fontWeight: "600", color: colors.textPrimary,
    textAlign: "center", marginBottom: 20,
  },
  modalButtons: { flexDirection: "row", gap: 10 },
  modalCancelButton: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    backgroundColor: colors.bgTertiary, alignItems: "center",
  },
  modalCancelText: { fontSize: 15, fontWeight: "600", color: colors.textSecondary },
  modalConfirmButton: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    backgroundColor: colors.accentPrimary, alignItems: "center",
  },
  modalConfirmText: { fontSize: 15, fontWeight: "700", color: colors.bgPrimary },

  reminderTimePickerWrapper: { marginBottom: 20 },
});
