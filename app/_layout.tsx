import { useEffect, useState, useCallback } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SQLiteProvider, useSQLiteContext } from "expo-sqlite";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { initializeDatabase } from "../src/db/database";
import { getProfile } from "../src/db/profile-repository";
import { colors } from "../src/theme/colors";
import notifee from "@notifee/react-native";
import { setupNotificationChannels, setupForegroundHandler, scheduleReminders } from "../src/services/notification-service";
import { consumeRescheduleFlag } from "../src/services/dnd-bypass";

function RootNavigator() {
  const db = useSQLiteContext();
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const router = useRouter();
  const segments = useSegments();

  const checkProfile = useCallback(async () => {
    const profile = await getProfile(db);
    setHasProfile(profile !== null);
  }, [db]);

  // Check profile on mount and whenever we navigate back to a tab
  useEffect(() => {
    checkProfile();
  }, [checkProfile]);

  // Re-check profile when segments change (e.g. after onboarding completes)
  useEffect(() => {
    if (segments.length > 0) {
      checkProfile();
    }
  }, [segments, checkProfile]);

  useEffect(() => {
    async function init() {
      await notifee.requestPermission();
      try {
        await setupNotificationChannels(db);
      } catch (e) {
        console.warn("[WR] Channel setup with DB failed, using defaults:", e);
        try { await setupNotificationChannels(); } catch {}
      }
    }
    init();
  }, []);

  // Foreground handler — only register after profile check completes
  useEffect(() => {
    if (hasProfile === null) return;
    const unsubscribe = setupForegroundHandler(db);
    return () => { unsubscribe(); };
  }, [db, hasProfile]);

  // Schedule notifications on every app open
  useEffect(() => {
    if (!hasProfile) return;
    (async () => {
      try {
        await consumeRescheduleFlag();
        await scheduleReminders(db);
      } catch {}
      // Check battery optimization once — Samsung aggressively kills background alarms
      try {
        let DndBypass: any = null;
        try { DndBypass = require("water-reminder-native-modules").DndBypassModule; } catch {}
        if (DndBypass) {
          // Restore volume if a previous DND boost was never restored
          await DndBypass.restoreVolumeIfNeeded();
          // Check battery optimization
          const disabled = await DndBypass.isBatteryOptimizationDisabled();
          if (!disabled) {
            await DndBypass.requestDisableBatteryOptimization();
          }
        }
      } catch {}
    })();
  }, [db, hasProfile]);

  // Redirect based on profile state
  useEffect(() => {
    if (hasProfile === null) return;

    const inOnboarding = segments[0] === "(onboarding)";

    if (hasProfile && inOnboarding) {
      router.replace("/(tabs)");
    } else if (!hasProfile && !inOnboarding) {
      router.replace("/(onboarding)/welcome");
    }
  }, [hasProfile, segments, router]);

  if (hasProfile === null) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bgPrimary },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(onboarding)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
      <SQLiteProvider databaseName="water-reminder.db" onInit={initializeDatabase}>
        <StatusBar style="light" />
        <RootNavigator />
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}
