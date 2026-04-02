<p align="center">
  <img src="assets/icon.png" width="120" height="120" alt="Water Reminder Logo" style="border-radius: 24px;" />
</p>

<h1 align="center">Water Reminder</h1>

<p align="center">
  <strong>Stay hydrated. Get reminded. Even in DND.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Android-3ddc84?logo=android&logoColor=white" />
  <img src="https://img.shields.io/badge/built%20with-React%20Native-61DAFB?logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Expo%20SDK-54-000020?logo=expo&logoColor=white" />
  <img src="https://img.shields.io/badge/license-MIT-blue" />
</p>

---

A water intake tracking app for Android with smart reminders that **break through Do Not Disturb and silent mode** — the one feature every other water app is missing.

Built with React Native (Expo), Kotlin native modules, and a native Android widget.

## Features

| Feature | Description |
|---------|-------------|
| **Progress Ring** | Beautiful circular progress on the home screen |
| **Quick Add** | Configurable preset buttons (100/200/300/500ml) |
| **Smart Reminders** | Interval + custom times, respects wake/sleep window |
| **DND Bypass** | Force notifications through silent/DND with temporary volume boost |
| **Snooze** | Pause DND bypass for 1–24h from notification or settings |
| **History Charts** | Daily, weekly, monthly, yearly bar charts with streak tracking |
| **Home Widget** | Shows %, intake, next reminder — reads SQLite directly |
| **Notification Actions** | "Drink" button adds water without opening the app |
| **Custom Sounds** | Bundled water sounds or pick any device notification sound |
| **Dark Theme** | Deep navy/cyan water-themed UI throughout |

## Screenshots

> Open the app on your device and take screenshots to replace these placeholders.

<p align="center">
  <img src="docs/screenshots/home.png" width="250" alt="Home" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/history.png" width="250" alt="History" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/settings.png" width="250" alt="Settings" />
</p>

<p align="center">
  <img src="docs/screenshots/widget.png" width="350" alt="Widget" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/notification.png" width="350" alt="Notification" />
</p>

## How DND Bypass Works

Most water reminder apps go silent when your phone is on DND. This one doesn't.

1. **Toggle "Bypass DND"** in Settings — app requests Android notification policy access
2. When a reminder fires, a native `AlarmManager` alarm **raises volume to max** 1 second before
3. The notification plays with full sound
4. A second exact alarm **restores your original volume** 6 seconds later
5. If the restore alarm is missed (battery optimization), the app restores volume on next open

You can **snooze** the bypass for 1–24 hours from the notification itself or from Settings.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native + Expo SDK 54 (managed workflow) |
| Navigation | expo-router (file-based routing) |
| Database | expo-sqlite (local, WAL mode, all timestamps UTC) |
| Notifications | Notifee (repeating daily triggers) |
| Native Modules | Kotlin via Expo Modules API |
| Audio | expo-audio (sound previews) |
| Widget | Native Android `AppWidgetProvider` |
| Build | Expo Prebuild + Gradle |

## Quick Start

```bash
# Clone
git clone https://github.com/user/water-reminder.git
cd water-reminder

# Install dependencies
make install

# Build and run on connected Android device
make android
```

## Release Build

```bash
# Generate signing keystore (first time only)
keytool -genkeypair -v -storetype PKCS12 \
  -keystore release.keystore \
  -alias water-reminder \
  -keyalg RSA -keysize 2048 -validity 10000

# Build signed APK
export KEYSTORE_PASS=your_password
make android-release
# → android/app/build/outputs/apk/release/app-release.apk

# Build AAB for Play Store
make android-bundle
```

## Make Targets

```
make help              Show all targets
make install           Install npm dependencies
make android           Debug build + run on device
make android-release   Signed release APK
make android-bundle    Signed release AAB (Play Store)
make dev               Expo dev server
make prebuild          Generate native project
make clean             Remove generated projects
make typecheck         TypeScript type checking
```

## Architecture

```
app/                          Screens (expo-router)
  (onboarding)/               4-step onboarding with back navigation
  (tabs)/                     Home, History, Settings
src/
  components/                 ProgressRing, BarChart, TimePicker, etc.
  db/                         SQLite schema, 5 repositories, migrations
  hooks/                      useProfile, useTodayIntake
  services/                   Notifications, DND bypass, widget bridge
modules/native-modules/       Kotlin Expo modules
  DndBypassModule             Volume control, alarms, battery optimization
  SoundPickerModule           Android ringtone picker
  WidgetBridgeModule          JS → SharedPreferences → widget
  DrinkActionReceiver         Native SQLite write from notification action
  VolumeBoostReceiver         Alarm-based volume boost/restore
  ChannelHelper               Notification channels with custom sound URIs
plugins/                      Expo config plugins (manifest, resources, signing)
```

**Key design decisions:**

- **All timestamps UTC** — `datetime('now')` in SQLite, `SimpleDateFormat` with UTC in Kotlin. All queries use `date(timestamp, 'localtime')` for day boundaries.
- **Notification "Drink" action writes SQLite natively** — `DrinkActionReceiver` runs without the JS runtime, so it works when the app is killed.
- **Widget reads SQLite directly** — no JS needed for refresh. Reads `files/SQLite/water-reminder.db` with `OPEN_READONLY`.
- **Volume boost uses two AlarmManager alarms** — one to raise, one to restore. Both survive process death. App-open safety net catches missed restores.
- **`scheduleReminders()` is serialized** via a promise chain — no overlapping calls, no dropped updates.

## Prerequisites

- Node.js 18+
- JDK 17 (`JAVA_HOME` must point to it)
- Android SDK (`ANDROID_HOME` must be set)
- Android device or emulator

## License

[MIT](LICENSE) — Soumya Ghosh Dastidar
