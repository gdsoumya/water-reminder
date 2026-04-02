import { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Water Reminder",
  slug: "water-reminder",
  description: "A simple app to track and remind you to drink water throughout the day.",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  scheme: "water-reminder",
  userInterfaceStyle: "dark",
  splash: {
    image: "./assets/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#0a1628",
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#0a1628",
    },
    package: "com.waterreminder.app",
  },
  ios: {
    bundleIdentifier: "com.waterreminder.app",
    supportsTablet: false,
  },
  plugins: [
    "expo-router",
    "expo-sqlite",
    ["@evennit/notifee-expo-plugin", {
      apsEnvMode: "development",
      iosDeploymentTarget: "13.4",
    }],
    "./plugins/java-toolchain-plugin",
    "./plugins/notifee-maven-plugin",
    "./plugins/dnd-bypass-plugin",
    "./plugins/widget-plugin",
    "./plugins/copy-sounds-plugin",
    "./plugins/signing-config-plugin",
  ],
});
