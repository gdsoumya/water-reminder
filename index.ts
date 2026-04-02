import "expo-router/entry";
import { setupBackgroundHandler } from "./src/services/notification-service";

// Register Notifee background handler at module scope.
// Quick-add uses native DrinkActionReceiver (no JS DB needed).
// Only snooze-dnd falls back to JS SQLite access.
setupBackgroundHandler();
