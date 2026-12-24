import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../src/driver';
import { MIGRATIONS, migrate } from '../src/migrations';
import * as r from '../src/repos';
import { memoryDb } from './nodeDb';

let db: Db;
const child = { name: 'Sam', role: 'child' as const, sex: 'male' as const, dob: '2015-03-02', puberty: null, menarcheDate: null, createdAt: '2026-11-12T10:00:00' };
beforeEach(async () => { db = memoryDb(); await migrate(db); });

describe('migrations', () => {
  it('reach the latest version and are safe to run again', async () => {
    expect(await migrate(db)).toBe(MIGRATIONS.length);
    expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version).toBe(MIGRATIONS.length);
  });
});

describe('profiles', () => {
  it('create, read, update, list', async () => {
    const id = await r.createProfile(db, child);
    await r.createProfile(db, { ...child, name: 'Ana', sex: 'female' });
    expect((await r.listProfiles(db)).map((p) => p.name)).toEqual(['Sam', 'Ana']);
    await r.updateProfile(db, id, { puberty: 'in_progress', name: 'Sammy' });
    expect(await r.getProfile(db, id)).toMatchObject({ name: 'Sammy', puberty: 'in_progress', dob: '2015-03-02' });
    await r.updateProfile(db, id, {});
  });
  it('parent heights upsert per parent and can be cleared', async () => {
    const id = await r.createProfile(db, child);
    await r.setParentHeight(db, id, { who: 'mother', cm: 163, source: 'reported' });
    await r.setParentHeight(db, id, { who: 'mother', cm: 164, source: 'measured' });
    await r.setParentHeight(db, id, { who: 'father', cm: 178, source: 'reported' });
    expect(await r.getParentHeights(db, id)).toEqual({ mother: { who: 'mother', cm: 164, source: 'measured' }, father: { who: 'father', cm: 178, source: 'reported' } });
    await r.clearParentHeight(db, id, 'father');
    expect((await r.getParentHeights(db, id)).father).toBeUndefined();
  });
  it('deleting a profile removes everything recorded for it and nothing else', async () => {
    const a = await r.createProfile(db, child);
    const b = await r.createProfile(db, { ...child, name: 'Ana' });
    for (const id of [a, b]) {
      await r.addMeasurement(db, id, { takenAt: '2026-11-01T08:00:00', heightCm: 140 });
      await r.setSleep(db, id, { day: '2026-11-01', bedtime: '22:00', wake: '07:00', hours: 9 });
      await r.setParentHeight(db, id, { who: 'mother', cm: 163, source: 'reported' });
    }
    await r.deleteProfile(db, a);
    expect(await r.listMeasurements(db, a)).toEqual([]);
    expect(await r.listSleep(db, a, '2026-01-01', '2026-12-31')).toEqual([]);
    expect((await r.listMeasurements(db, b)).length).toBe(1);
    expect((await r.getParentHeights(db, b)).mother).toBeDefined();
  });
  it('delete also drops the settings kept under the profile id, and only those', async () => {
    const a = await r.createProfile(db, child);
    const b = await r.createProfile(db, { ...child, name: 'Alex' });
    await r.setSetting(db, `buddy:${a}`, '{"name":"Jack"}');
    await r.setSetting(db, `buddy:${b}`, '{"name":"Pip"}');
    await r.setSetting(db, `goal_cm_${a}`, '180');
    await r.setSetting(db, `goal_cm_${b}`, '170');
    await r.setSetting(db, 'unit', 'in');
    await r.deleteProfile(db, a);
    expect(await r.getSetting(db, `buddy:${a}`)).toBeNull();
    expect(await r.getSetting(db, `buddy:${b}`)).toBe('{"name":"Pip"}');
    expect(await r.getSetting(db, `goal_cm_${a}`)).toBeNull();
    expect(await r.getSetting(db, `goal_cm_${b}`)).toBe('170');
    expect(await r.getSetting(db, 'unit')).toBe('in');
  });
});

describe('measurements', () => {
  it('come back oldest first with optional weight', async () => {
    const id = await r.createProfile(db, child);
    await r.addMeasurement(db, id, { takenAt: '2026-11-01T08:00:00', heightCm: 141.2, weightKg: 34 });
    const first = await r.addMeasurement(db, id, { takenAt: '2026-05-01T08:00:00', heightCm: 138 });
    const rows = await r.listMeasurements(db, id);
    expect(rows.map((m) => m.heightCm)).toEqual([138, 141.2]);
    expect(rows[0]!.weightKg).toBeNull();
    await r.deleteMeasurement(db, first);
    expect((await r.listMeasurements(db, id)).length).toBe(1);
  });
});

describe('food', () => {
  const egg = { day: '2026-11-10', meal: 'breakfast' as const, eatenAt: '2026-11-10T07:30:00', source: 'fndds' as const, ref: '31105', description: 'Egg, scrambled', portion: '1 large', grams: 61, nutrients: { protein_g: 6.1, calcium_mg: 40 }, groups: { protein: 1 } };
  it('round-trips nutrients and groups, by day and by range', async () => {
    const id = await r.createProfile(db, child);
    await r.addFoodLog(db, id, egg);
    await r.addFoodLog(db, id, { ...egg, day: '2026-11-11', eatenAt: '2026-11-11T07:30:00' });
    expect((await r.listFoodForDay(db, id, '2026-11-10'))[0]).toMatchObject({ description: 'Egg, scrambled', nutrients: { protein_g: 6.1, calcium_mg: 40 }, groups: { protein: 1 } });
    expect((await r.listFoodBetween(db, id, '2026-11-10', '2026-11-11')).length).toBe(2);
  });
  it('"Again?" chips: most logged first, one per food, filtered by meal', async () => {
    const id = await r.createProfile(db, child);
    for (let i = 0; i < 3; i++) await r.addFoodLog(db, id, { ...egg, grams: 61 + i });
    await r.addFoodLog(db, id, { ...egg, description: 'Toast', ref: '51000' });
    await r.addFoodLog(db, id, { ...egg, description: 'Pizza', meal: 'dinner' });
    const chips = await r.frequentFoods(db, id, 'breakfast', 5);
    expect(chips.map((c) => c.description).sort()).toEqual(['Egg, scrambled', 'Toast']);
    expect(chips.find((c) => c.description === 'Egg, scrambled')!.grams).toBe(63); // newest portion
    expect((await r.frequentFoods(db, id, null, 5)).length).toBe(3);
    expect((await r.frequentFoods(db, id, null, 1))[0]!.description).toBe('Egg, scrambled');
  });
  it('day review and barcode cache upsert', async () => {
    const id = await r.createProfile(db, child);
    await r.setDayReview(db, id, '2026-11-10', true, '2026-11-10T21:00:00');
    await r.setDayReview(db, id, '2026-11-10', false, '2026-11-10T21:05:00');
    expect(await r.listDayReviews(db, id, '2026-11-01', '2026-11-30')).toEqual([{ day: '2026-11-10', usualDay: false }]);
    await r.cacheBarcode(db, '012345', '{"a":1}', '2026-11-10T10:00:00');
    await r.cacheBarcode(db, '012345', '{"a":2}', '2026-11-11T10:00:00');
    expect(await r.getCachedBarcode(db, '012345')).toEqual({ json: '{"a":2}', fetchedAt: '2026-11-11T10:00:00' });
    expect(await r.getCachedBarcode(db, 'nope')).toBeNull();
  });
});

describe('habits and check-ins', () => {
  it('one sleep and one activity row per day; routines once per day', async () => {
    const id = await r.createProfile(db, child);
    await r.setSleep(db, id, { day: '2026-11-10', bedtime: '22:30', wake: '07:00', hours: 8.5 });
    await r.setSleep(db, id, { day: '2026-11-10', bedtime: '22:00', wake: '07:00', hours: 9 });
    expect(await r.listSleep(db, id, '2026-11-01', '2026-11-30')).toEqual([{ day: '2026-11-10', bedtime: '22:00', wake: '07:00', hours: 9 }]);
    await r.setActivity(db, id, { day: '2026-11-10', minutes: 45, boneStrengthening: true });
    expect(await r.listActivity(db, id, '2026-11-01', '2026-11-30')).toEqual([{ day: '2026-11-10', minutes: 45, boneStrengthening: true }]);
    await r.completeRoutine(db, id, '2026-11-10', 'posture');
    await r.completeRoutine(db, id, '2026-11-10', 'posture');
    expect(await r.listRoutineCompletions(db, id, '2026-11-01', '2026-11-30')).toEqual([{ day: '2026-11-10', routineId: 'posture' }]);
  });
  it('check-in days are the distinct days with any entry, per profile', async () => {
    const a = await r.createProfile(db, child);
    const b = await r.createProfile(db, { ...child, name: 'Ana' });
    await r.setSleep(db, a, { day: '2026-11-10', bedtime: '22:00', wake: '07:00', hours: 9 });
    await r.setActivity(db, a, { day: '2026-11-10', minutes: 30, boneStrengthening: false });
    await r.completeRoutine(db, a, '2026-11-11', 'jumps');
    await r.addMeasurement(db, a, { takenAt: '2026-11-12T08:00:00', heightCm: 140 });
    await r.setSleep(db, b, { day: '2026-11-01', bedtime: '22:00', wake: '07:00', hours: 9 });
    expect(await r.checkInDays(db, a)).toEqual(['2026-11-10', '2026-11-11', '2026-11-12']);
  });
  it('settings upsert', async () => {
    expect(await r.getSetting(db, 'unit')).toBeNull();
    await r.setSetting(db, 'unit', 'cm');
    await r.setSetting(db, 'unit', 'in');
    expect(await r.getSetting(db, 'unit')).toBe('in');
  });
});
