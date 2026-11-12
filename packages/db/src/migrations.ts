import type { Db } from './driver';

/** Append only. Each entry runs once, in order; never edit a shipped entry. */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE profile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('self','child')),
    sex TEXT NOT NULL CHECK (sex IN ('male','female')),
    dob TEXT NOT NULL,
    puberty TEXT CHECK (puberty IN ('not_started','in_progress','mostly_done')),
    menarche_date TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE parent_height (
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    who TEXT NOT NULL CHECK (who IN ('mother','father')),
    cm REAL NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('measured','reported')),
    PRIMARY KEY (profile_id, who)
  );
  CREATE TABLE measurement (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    taken_at TEXT NOT NULL,
    height_cm REAL NOT NULL,
    weight_kg REAL
  );
  CREATE INDEX measurement_profile ON measurement(profile_id, taken_at);
  CREATE TABLE prediction_snapshot (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    made_at TEXT NOT NULL,
    engine_version TEXT NOT NULL,
    method TEXT NOT NULL,
    point_cm REAL NOT NULL,
    low_cm REAL NOT NULL,
    high_cm REAL NOT NULL
  );
  CREATE TABLE food_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    meal TEXT NOT NULL CHECK (meal IN ('breakfast','lunch','dinner','snack')),
    eaten_at TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('fndds','barcode','label','quick')),
    ref TEXT,
    description TEXT NOT NULL,
    portion TEXT,
    grams REAL NOT NULL,
    nutrients TEXT NOT NULL,
    groups TEXT NOT NULL DEFAULT '{}'
  );
  CREATE INDEX food_log_day ON food_log(profile_id, day);
  CREATE TABLE day_review (
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    usual_day INTEGER NOT NULL,
    reviewed_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, day)
  );
  CREATE TABLE barcode_cache (
    barcode TEXT PRIMARY KEY,
    json TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  );
  CREATE TABLE sleep_log (
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    bedtime TEXT NOT NULL,
    wake TEXT NOT NULL,
    hours REAL NOT NULL,
    PRIMARY KEY (profile_id, day)
  );
  CREATE TABLE activity_log (
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    bone_strengthening INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (profile_id, day)
  );
  CREATE TABLE routine_completion (
    profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    routine_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, day, routine_id)
  );
  CREATE TABLE setting (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

/** Brings a database to the latest schema. Safe to call on every launch. */
export async function migrate(db: Db): Promise<number> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  for (; version < MIGRATIONS.length; version++) {
    await db.execAsync(`BEGIN;${MIGRATIONS[version]}PRAGMA user_version = ${version + 1};COMMIT;`);
  }
  return version;
}
