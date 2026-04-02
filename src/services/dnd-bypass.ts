import { Platform, Linking } from "react-native";

let DndBypass: any = null;
try {
  DndBypass = require("water-reminder-native-modules").DndBypassModule;
} catch {
  // Module not available (e.g. Expo Go)
}

export async function isDndAccessGranted(): Promise<boolean> {
  if (Platform.OS !== "android" || !DndBypass) return false;
  try {
    return await DndBypass.isAccessGranted();
  } catch {
    return false;
  }
}

export async function openDndPolicySettings(): Promise<void> {
  if (Platform.OS !== "android") return;
  if (DndBypass) {
    try {
      DndBypass.openPolicySettings();
      return;
    } catch {
      // Fall through to intent approach
    }
  }
  try {
    await Linking.sendIntent("android.settings.NOTIFICATION_POLICY_ACCESS_SETTINGS");
  } catch {
    await Linking.openSettings();
  }
}

export async function raiseVolumeTemporarily(delayMs: number = 5000): Promise<boolean> {
  if (Platform.OS !== "android" || !DndBypass) return false;
  try {
    return await DndBypass.raiseVolumeTemporarily(delayMs);
  } catch {
    return false;
  }
}

export async function scheduleVolumeBoosts(timestamps: number[]): Promise<boolean> {
  if (Platform.OS !== "android" || !DndBypass) return false;
  try {
    return await DndBypass.scheduleVolumeBoosts(timestamps);
  } catch {
    return false;
  }
}

export async function cancelVolumeBoosts(): Promise<boolean> {
  if (Platform.OS !== "android" || !DndBypass) return false;
  try {
    return await DndBypass.cancelVolumeBoosts();
  } catch {
    return false;
  }
}

export async function consumeRescheduleFlag(): Promise<boolean> {
  if (Platform.OS !== "android" || !DndBypass) return false;
  try {
    return await DndBypass.consumeRescheduleFlag();
  } catch {
    return false;
  }
}
