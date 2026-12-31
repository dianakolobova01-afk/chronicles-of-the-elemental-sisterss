CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS players (
  telegram_id INTEGER PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL DEFAULT 'Путник',
  gender TEXT NOT NULL DEFAULT 'не указан',
  archetype TEXT NOT NULL DEFAULT 'Искатель',
  theme TEXT NOT NULL DEFAULT 'air',
  reminder_time TEXT NOT NULL DEFAULT '21:00',
  tz_offset_minutes INTEGER NOT NULL DEFAULT 180,
  active_month_id INTEGER NOT NULL DEFAULT 1,
  month_completed INTEGER NOT NULL DEFAULT 0,
  is_last_week INTEGER NOT NULL DEFAULT 0,
  is_last_day INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  streak_days INTEGER NOT NULL DEFAULT 0,
  skip_tickets INTEGER NOT NULL DEFAULT 0,
  day_bonuses INTEGER NOT NULL DEFAULT 0,
  key_shards_from_chest INTEGER NOT NULL DEFAULT 0,
  key_unlocked INTEGER NOT NULL DEFAULT 0,
  card_unlocked INTEGER NOT NULL DEFAULT 0,
  vortex_x15_used INTEGER NOT NULL DEFAULT 0,
  vortex_x2_used INTEGER NOT NULL DEFAULT 0,
  insurance_applied INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
