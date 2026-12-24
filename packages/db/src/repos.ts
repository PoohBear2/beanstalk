import type { Db } from './driver';

export type Sex = 'male' | 'female';
export type Puberty = 'not_started' | 'in_progress' | 'mostly_done';
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type FoodSource = 'fndds' | 'barcode' | 'label' | 'quick';

export interface Profile {
  id: number; name: string; role: 'self' | 'child'; sex: Sex; dob: string;
  puberty: Puberty | null; menarcheDate: string | null; createdAt: string;
}
export interface ParentHeightRow { who: 'mother' | 'father'; cm: number; source: 'measured' | 'reported' }
export interface MeasurementRow { id: number; takenAt: string; heightCm: number; weightKg: number | null }
export interface FoodLogRow {
  id: number; day: string; meal: Meal; eatenAt: string; source: FoodSource; ref: string | null;
  description: string; portion: string | null; grams: number;
  nutrients: Record<string, number>; groups: Record<string, number>;
}
export interface SleepRow { day: string; bedtime: string; wake: string; hours: number }
export interface ActivityRow { day: string; minutes: number; boneStrengthening: boolean }

// ---- settings -------------------------------------------------------------------------------
export async function getSetting(db: Db, key: string): Promise<string | null> {
  return (await db.getFirstAsync<{ value: string }>('SELECT value FROM setting WHERE key = ?', [key]))?.value ?? null;
}
export async function setSetting(db: Db, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT INTO setting(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
}

// ---- profiles -------------------------------------------------------------------------------
type ProfileSql = { id: number; name: string; role: 'self' | 'child'; sex: Sex; dob: string; puberty: Puberty | null; menarche_date: string | null; created_at: string };
const toProfile = (r: ProfileSql): Profile => ({ id: r.id, name: r.name, role: r.role, sex: r.sex, dob: r.dob, puberty: r.puberty, menarcheDate: r.menarche_date, createdAt: r.created_at });

export async function createProfile(db: Db, p: Omit<Profile, 'id'>): Promise<number> {
  const r = await db.runAsync(
    'INSERT INTO profile(name, role, sex, dob, puberty, menarche_date, created_at) VALUES(?,?,?,?,?,?,?)',
    [p.name, p.role, p.sex, p.dob, p.puberty, p.menarcheDate, p.createdAt],
  );
  return r.lastInsertRowId;
}
export async function listProfiles(db: Db): Promise<Profile[]> {
  return (await db.getAllAsync<ProfileSql>('SELECT * FROM profile ORDER BY id')).map(toProfile);
}
export async function getProfile(db: Db, id: number): Promise<Profile | null> {
  const r = await db.getFirstAsync<ProfileSql>('SELECT * FROM profile WHERE id = ?', [id]);
  return r ? toProfile(r) : null;
}
export async function updateProfile(db: Db, id: number, patch: Partial<Pick<Profile, 'name' | 'sex' | 'dob' | 'puberty' | 'menarcheDate'>>): Promise<void> {
  const cols: Record<string, string> = { name: 'name', sex: 'sex', dob: 'dob', puberty: 'puberty', menarcheDate: 'menarche_date' };
  const keys = Object.keys(patch).filter((k) => k in cols) as (keyof typeof patch)[];
  if (keys.length === 0) return;
  await db.runAsync(`UPDATE profile SET ${keys.map((k) => `${cols[k]} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => (patch[k] ?? null) as string | null), id]);
}
/** Removes the profile and, by cascade, everything recorded for it; also the settings kept under its id. */
export async function deleteProfile(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM profile WHERE id = ?', [id]);
  // A later profile can be given the same id, and must not inherit these.
  await db.runAsync('DELETE FROM setting WHERE key IN (?, ?)', [`buddy:${id}`, `goal_cm_${id}`]);
}

export async function setParentHeight(db: Db, profileId: number, h: ParentHeightRow): Promise<void> {
  await db.runAsync(
    'INSERT INTO parent_height(profile_id, who, cm, source) VALUES(?,?,?,?) ON CONFLICT(profile_id, who) DO UPDATE SET cm = excluded.cm, source = excluded.source',
    [profileId, h.who, h.cm, h.source],
  );
}
export async function clearParentHeight(db: Db, profileId: number, who: 'mother' | 'father'): Promise<void> {
  await db.runAsync('DELETE FROM parent_height WHERE profile_id = ? AND who = ?', [profileId, who]);
}
export async function getParentHeights(db: Db, profileId: number): Promise<{ mother?: ParentHeightRow; father?: ParentHeightRow }> {
  const rows = await db.getAllAsync<ParentHeightRow>('SELECT who, cm, source FROM parent_height WHERE profile_id = ?', [profileId]);
  return { mother: rows.find((r) => r.who === 'mother'), father: rows.find((r) => r.who === 'father') };
}

// ---- measurements ---------------------------------------------------------------------------
export async function addMeasurement(db: Db, profileId: number, m: { takenAt: string; heightCm: number; weightKg?: number | null }): Promise<number> {
  const r = await db.runAsync('INSERT INTO measurement(profile_id, taken_at, height_cm, weight_kg) VALUES(?,?,?,?)', [profileId, m.takenAt, m.heightCm, m.weightKg ?? null]);
  return r.lastInsertRowId;
}
export async function listMeasurements(db: Db, profileId: number): Promise<MeasurementRow[]> {
  return db.getAllAsync<MeasurementRow>('SELECT id, taken_at AS takenAt, height_cm AS heightCm, weight_kg AS weightKg FROM measurement WHERE profile_id = ? ORDER BY taken_at, id', [profileId]);
}
export async function deleteMeasurement(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM measurement WHERE id = ?', [id]);
}

export async function savePredictionSnapshot(db: Db, profileId: number, s: { madeAt: string; engineVersion: string; method: string; pointCm: number; lowCm: number; highCm: number }): Promise<void> {
  await db.runAsync('INSERT INTO prediction_snapshot(profile_id, made_at, engine_version, method, point_cm, low_cm, high_cm) VALUES(?,?,?,?,?,?,?)', [profileId, s.madeAt, s.engineVersion, s.method, s.pointCm, s.lowCm, s.highCm]);
}

// ---- food -----------------------------------------------------------------------------------
type FoodSql = Omit<FoodLogRow, 'nutrients' | 'groups'> & { nutrients: string; groups: string };
const toFood = (r: FoodSql): FoodLogRow => ({ ...r, nutrients: JSON.parse(r.nutrients), groups: JSON.parse(r.groups) });
const FOOD_COLS = 'id, day, meal, eaten_at AS eatenAt, source, ref, description, portion, grams, nutrients, groups';

export async function addFoodLog(db: Db, profileId: number, f: Omit<FoodLogRow, 'id'>): Promise<number> {
  const r = await db.runAsync(
    'INSERT INTO food_log(profile_id, day, meal, eaten_at, source, ref, description, portion, grams, nutrients, groups) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
    [profileId, f.day, f.meal, f.eatenAt, f.source, f.ref, f.description, f.portion, f.grams, JSON.stringify(f.nutrients), JSON.stringify(f.groups)],
  );
  return r.lastInsertRowId;
}
export async function listFoodForDay(db: Db, profileId: number, day: string): Promise<FoodLogRow[]> {
  return (await db.getAllAsync<FoodSql>(`SELECT ${FOOD_COLS} FROM food_log WHERE profile_id = ? AND day = ? ORDER BY eaten_at, id`, [profileId, day])).map(toFood);
}
export async function listFoodBetween(db: Db, profileId: number, fromDay: string, toDay: string): Promise<FoodLogRow[]> {
  return (await db.getAllAsync<FoodSql>(`SELECT ${FOOD_COLS} FROM food_log WHERE profile_id = ? AND day BETWEEN ? AND ? ORDER BY day, eaten_at, id`, [profileId, fromDay, toDay])).map(toFood);
}
export async function deleteFoodLog(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM food_log WHERE id = ?', [id]);
}
/** Foods logged most often, newest portion first: the "Again?" chips. */
export async function frequentFoods(db: Db, profileId: number, meal: Meal | null, limit: number): Promise<FoodLogRow[]> {
  const rows = await db.getAllAsync<FoodSql>(
    `SELECT ${FOOD_COLS} FROM food_log WHERE id IN (
       SELECT MAX(id) FROM food_log WHERE profile_id = ? AND (? IS NULL OR meal = ?)
       GROUP BY description ORDER BY COUNT(*) DESC, MAX(id) DESC LIMIT ?)
     ORDER BY id DESC`,
    [profileId, meal, meal, limit],
  );
  return rows.map(toFood);
}
export async function setDayReview(db: Db, profileId: number, day: string, usualDay: boolean, reviewedAt: string): Promise<void> {
  await db.runAsync('INSERT INTO day_review(profile_id, day, usual_day, reviewed_at) VALUES(?,?,?,?) ON CONFLICT(profile_id, day) DO UPDATE SET usual_day = excluded.usual_day, reviewed_at = excluded.reviewed_at', [profileId, day, usualDay ? 1 : 0, reviewedAt]);
}
export async function listDayReviews(db: Db, profileId: number, fromDay: string, toDay: string): Promise<{ day: string; usualDay: boolean }[]> {
  const rows = await db.getAllAsync<{ day: string; usual_day: number }>('SELECT day, usual_day FROM day_review WHERE profile_id = ? AND day BETWEEN ? AND ? ORDER BY day', [profileId, fromDay, toDay]);
  return rows.map((r) => ({ day: r.day, usualDay: r.usual_day === 1 }));
}
export async function getCachedBarcode(db: Db, barcode: string): Promise<{ json: string; fetchedAt: string } | null> {
  return db.getFirstAsync<{ json: string; fetchedAt: string }>('SELECT json, fetched_at AS fetchedAt FROM barcode_cache WHERE barcode = ?', [barcode]);
}
export async function cacheBarcode(db: Db, barcode: string, json: string, fetchedAt: string): Promise<void> {
  await db.runAsync('INSERT INTO barcode_cache(barcode, json, fetched_at) VALUES(?,?,?) ON CONFLICT(barcode) DO UPDATE SET json = excluded.json, fetched_at = excluded.fetched_at', [barcode, json, fetchedAt]);
}

// ---- habits ---------------------------------------------------------------------------------
export async function setSleep(db: Db, profileId: number, s: SleepRow): Promise<void> {
  await db.runAsync('INSERT INTO sleep_log(profile_id, day, bedtime, wake, hours) VALUES(?,?,?,?,?) ON CONFLICT(profile_id, day) DO UPDATE SET bedtime = excluded.bedtime, wake = excluded.wake, hours = excluded.hours', [profileId, s.day, s.bedtime, s.wake, s.hours]);
}
export async function listSleep(db: Db, profileId: number, fromDay: string, toDay: string): Promise<SleepRow[]> {
  return db.getAllAsync<SleepRow>('SELECT day, bedtime, wake, hours FROM sleep_log WHERE profile_id = ? AND day BETWEEN ? AND ? ORDER BY day', [profileId, fromDay, toDay]);
}
export async function setActivity(db: Db, profileId: number, a: ActivityRow): Promise<void> {
  await db.runAsync('INSERT INTO activity_log(profile_id, day, minutes, bone_strengthening) VALUES(?,?,?,?) ON CONFLICT(profile_id, day) DO UPDATE SET minutes = excluded.minutes, bone_strengthening = excluded.bone_strengthening', [profileId, a.day, a.minutes, a.boneStrengthening ? 1 : 0]);
}
export async function listActivity(db: Db, profileId: number, fromDay: string, toDay: string): Promise<ActivityRow[]> {
  const rows = await db.getAllAsync<{ day: string; minutes: number; bone_strengthening: number }>('SELECT day, minutes, bone_strengthening FROM activity_log WHERE profile_id = ? AND day BETWEEN ? AND ? ORDER BY day', [profileId, fromDay, toDay]);
  return rows.map((r) => ({ day: r.day, minutes: r.minutes, boneStrengthening: r.bone_strengthening === 1 }));
}
export async function completeRoutine(db: Db, profileId: number, day: string, routineId: string): Promise<void> {
  await db.runAsync('INSERT OR IGNORE INTO routine_completion(profile_id, day, routine_id) VALUES(?,?,?)', [profileId, day, routineId]);
}
export async function listRoutineCompletions(db: Db, profileId: number, fromDay: string, toDay: string): Promise<{ day: string; routineId: string }[]> {
  return db.getAllAsync<{ day: string; routineId: string }>('SELECT day, routine_id AS routineId FROM routine_completion WHERE profile_id = ? AND day BETWEEN ? AND ? ORDER BY day', [profileId, fromDay, toDay]);
}
/** Days on which the profile checked in with anything: the input to the streak. */
export async function checkInDays(db: Db, profileId: number): Promise<string[]> {
  const rows = await db.getAllAsync<{ day: string }>(
    `SELECT day FROM sleep_log WHERE profile_id = ?1
     UNION SELECT day FROM activity_log WHERE profile_id = ?1
     UNION SELECT day FROM routine_completion WHERE profile_id = ?1
     UNION SELECT day FROM food_log WHERE profile_id = ?1
     UNION SELECT substr(taken_at, 1, 10) FROM measurement WHERE profile_id = ?1
     ORDER BY day`,
    [profileId],
  );
  return rows.map((r) => r.day);
}
