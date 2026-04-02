export const CREATE_TABLES = `
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS user_profile (
    id INTEGER PRIMARY KEY DEFAULT 1,
    gender TEXT NOT NULL,
    weight_kg REAL NOT NULL,
    activity_level TEXT NOT NULL,
    daily_goal_ml INTEGER NOT NULL,
    unit_preference TEXT NOT NULL DEFAULT 'ml',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS water_intake (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_ml INTEGER NOT NULL,
    timestamp TEXT NOT NULL DEFAULT (datetime('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reminder_schedule (
    id INTEGER PRIMARY KEY DEFAULT 1,
    enabled INTEGER NOT NULL DEFAULT 1,
    interval_enabled INTEGER NOT NULL DEFAULT 1,
    custom_enabled INTEGER NOT NULL DEFAULT 0,
    wake_time TEXT NOT NULL DEFAULT '07:00',
    sleep_time TEXT NOT NULL DEFAULT '22:00',
    interval_minutes INTEGER NOT NULL DEFAULT 60
  );

  CREATE TABLE IF NOT EXISTS custom_reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    schedule_id INTEGER NOT NULL REFERENCES reminder_schedule(id),
    time TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS quick_add_presets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_ml INTEGER NOT NULL,
    sort_order INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS dnd_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    bypass_enabled INTEGER NOT NULL DEFAULT 0,
    snooze_until TEXT
  );

  CREATE TABLE IF NOT EXISTS notification_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    quick_add_ml INTEGER NOT NULL DEFAULT 200,
    sound_type TEXT NOT NULL DEFAULT 'bundled',
    sound_uri TEXT NOT NULL DEFAULT 'water_fill'
  );
`;

export const SEED_SINGLETON_ROWS = `
  INSERT OR IGNORE INTO reminder_schedule (id) VALUES (1);
  INSERT OR IGNORE INTO dnd_settings (id) VALUES (1);
  INSERT OR IGNORE INTO notification_settings (id) VALUES (1);
`;

export const SEED_PRESETS = `
  INSERT INTO quick_add_presets (amount_ml, sort_order) VALUES (100, 1);
  INSERT INTO quick_add_presets (amount_ml, sort_order) VALUES (200, 2);
  INSERT INTO quick_add_presets (amount_ml, sort_order) VALUES (300, 3);
  INSERT INTO quick_add_presets (amount_ml, sort_order) VALUES (500, 4);
`;
