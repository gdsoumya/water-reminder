import { useRef, useEffect } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useAudioPlayer, AudioSource } from "expo-audio";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import type { SoundType } from "../types";

const waterFill = require("../../assets/sounds/water_fill.mp3");
const waterDrop = require("../../assets/sounds/water_drop.mp3");
const glassPour = require("../../assets/sounds/glass_pour.mp3");
const stream = require("../../assets/sounds/stream.mp3");

const BUNDLED_SOUNDS: { id: string; label: string; icon: string; file: AudioSource }[] = [
  { id: "water_fill", label: "Water Fill", icon: "💧", file: waterFill },
  { id: "water_drop", label: "Water Drop", icon: "💦", file: waterDrop },
  { id: "glass_pour", label: "Glass Pour", icon: "🥛", file: glassPour },
  { id: "stream", label: "Stream", icon: "🌊", file: stream },
];

interface SoundPickerProps {
  soundType: SoundType;
  soundUri: string;
  onSelectBundled: (uri: string) => void;
  onSelectSystem: () => void;
  systemSoundName?: string;
}

export function SoundPicker({
  soundType,
  soundUri,
  onSelectBundled,
  onSelectSystem,
  systemSoundName,
}: SoundPickerProps) {
  const player = useAudioPlayer(null);

  useEffect(() => {
    return () => { try { player.pause(); } catch {} };
  }, []);

  const playPreview = (file: AudioSource) => {
    try {
      player.replace(file);
      player.play();
    } catch {
      // Ignore playback errors
    }
  };

  const handleSelectBundled = (id: string) => {
    const entry = BUNDLED_SOUNDS.find((s) => s.id === id);
    if (entry) {
      playPreview(entry.file);
    }
    onSelectBundled(id);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Bundled Sounds</Text>
      {BUNDLED_SOUNDS.map((sound) => {
        const isSelected = soundType === "bundled" && soundUri === sound.id;
        return (
          <Pressable
            key={sound.id}
            style={[styles.soundRow, isSelected && styles.soundRowActive]}
            onPress={() => handleSelectBundled(sound.id)}
          >
            <Text style={styles.soundIcon}>{sound.icon}</Text>
            <Text style={styles.soundLabel}>{sound.label}</Text>
            {isSelected && (
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.accentPrimary}
              />
            )}
          </Pressable>
        );
      })}
      <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
        Device Sound
      </Text>
      <Pressable
        style={[
          styles.soundRow,
          soundType === "system" && styles.soundRowActive,
        ]}
        onPress={onSelectSystem}
      >
        <Text style={styles.soundIcon}>📱</Text>
        <Text style={styles.soundLabel}>
          {soundType === "system" && systemSoundName
            ? systemSoundName
            : "Choose from device..."}
        </Text>
        {soundType === "system" && (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={colors.accentPrimary}
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  soundRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgTertiary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  soundRowActive: { borderWidth: 1, borderColor: colors.accentPrimary },
  soundIcon: { fontSize: 20 },
  soundLabel: { flex: 1, fontSize: 15, color: colors.textPrimary },
});
