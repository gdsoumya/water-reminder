import { Platform } from "react-native";

let SoundPicker: any = null;
try {
  SoundPicker = require("water-reminder-native-modules").SoundPickerModule;
} catch {
  // Module not available (e.g. Expo Go)
}

export async function openRingtonePicker(): Promise<{ uri: string; title: string } | null> {
  if (Platform.OS !== "android" || !SoundPicker) return null;
  try {
    return await SoundPicker.openRingtonePicker();
  } catch {
    return null;
  }
}
