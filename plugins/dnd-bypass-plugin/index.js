const { withAndroidManifest, createRunOncePlugin } = require("@expo/config-plugins");

function withDndBypass(config) {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;

    // Add permissions
    if (!manifest["uses-permission"]) {
      manifest["uses-permission"] = [];
    }

    const permissions = [
      "android.permission.ACCESS_NOTIFICATION_POLICY",
      "android.permission.SCHEDULE_EXACT_ALARM",
      "android.permission.USE_EXACT_ALARM",
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
    ];

    for (const perm of permissions) {
      const has = manifest["uses-permission"].some(
        (p) => p.$?.["android:name"] === perm
      );
      if (!has) {
        manifest["uses-permission"].push({ $: { "android:name": perm } });
      }
    }

    // Register VolumeBoostReceiver
    const app = manifest.application?.[0];
    if (app) {
      if (!app.receiver) app.receiver = [];

      const hasReceiver = app.receiver.some(
        (r) => r.$?.["android:name"] === "com.waterreminder.modules.VolumeBoostReceiver"
      );

      if (!hasReceiver) {
        app.receiver.push({
          $: {
            "android:name": "com.waterreminder.modules.VolumeBoostReceiver",
            "android:exported": "false",
          },
          "intent-filter": [
            {
              action: [
                { $: { "android:name": "com.waterreminder.VOLUME_BOOST" } },
                { $: { "android:name": "com.waterreminder.VOLUME_RESTORE" } },
              ],
            },
          ],
        });
      }

      // Register RescheduleReceiver for boot and daily reschedule
      const hasReschedule = app.receiver.some(
        (r) => r.$?.["android:name"] === "com.waterreminder.modules.RescheduleReceiver"
      );
      if (!hasReschedule) {
        app.receiver.push({
          $: {
            "android:name": "com.waterreminder.modules.RescheduleReceiver",
            "android:exported": "true",
          },
          "intent-filter": [
            {
              action: [
                { $: { "android:name": "android.intent.action.BOOT_COMPLETED" } },
                { $: { "android:name": "com.waterreminder.RESCHEDULE" } },
              ],
            },
          ],
        });
      }

      // Register DrinkActionReceiver for notification drink action
      const hasDrink = app.receiver.some(
        (r) => r.$?.["android:name"] === "com.waterreminder.modules.DrinkActionReceiver"
      );
      if (!hasDrink) {
        app.receiver.push({
          $: {
            "android:name": "com.waterreminder.modules.DrinkActionReceiver",
            "android:exported": "false",
          },
          "intent-filter": [
            {
              action: [
                { $: { "android:name": "com.waterreminder.ACTION_DRINK" } },
              ],
            },
          ],
        });
      }
    }

    return config;
  });
}

module.exports = createRunOncePlugin(withDndBypass, "dnd-bypass-plugin", "1.0.0");
