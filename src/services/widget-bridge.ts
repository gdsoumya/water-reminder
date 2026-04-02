import { Platform } from "react-native";

let WidgetBridge: any = null;
try {
  WidgetBridge = require("water-reminder-native-modules").WidgetBridgeModule;
} catch {
  // Module not available (e.g. Expo Go)
}

export async function updateWidgetData(
  total: number,
  goal: number,
  quickAddAmount: number,
  nextReminder: string = ""
): Promise<void> {
  if (Platform.OS !== "android" || !WidgetBridge) return;
  try {
    WidgetBridge.updateData(total, goal, quickAddAmount, nextReminder);
  } catch {
    // Widget bridge not available
  }
}
