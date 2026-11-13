import { addFoodLog, addMeasurement, completeRoutine, createProfile, deleteProfile, listProfiles, setActivity, setDayReview, setParentHeight, setSetting, setSleep, type Db, type Meal } from '@beanstalk/db';
import { foodEntry } from '@/features/food/logEntry';
import { getPortions, searchFoods } from '@/services/foodDb';
import { addDays, localDay, localStamp } from '@/state/dates';

/** True only in builds made with EXPO_PUBLIC_DEMO=1 (store screenshots, demos). Never in a store build. */
export const DEMO_BUILD = process.env.EXPO_PUBLIC_DEMO === '1';

const HEIGHTS: [monthsAgo: number, cm: number][] = [[18, 154.0], [15, 156.3], [12, 158.7], [9, 160.9], [6, 162.8], [3, 164.3], [0, 165.6]];
const MEALS: [Meal, hour: number, foods: string[]][] = [
  ['breakfast', 7, ['scrambled egg', 'toast', 'milk whole']],
  ['lunch', 12, ['chicken sandwich', 'apple raw']],
  ['dinner', 19, ['spaghetti with meat sauce', 'broccoli cooked', 'yogurt']],
];

/** Replaces everything on the phone with one made-up 14-year-old and eighteen months of entries. */
export async function loadDemo(db: Db): Promise<void> {
  if (!DEMO_BUILD) return;
  for (const p of await listProfiles(db)) await deleteProfile(db, p.id);
  const today = localDay();
  const id = await createProfile(db, { name: 'Me', role: 'self', sex: 'male', dob: '2012-05-01', puberty: 'in_progress', menarcheDate: null, createdAt: localStamp() });
  await setParentHeight(db, id, { who: 'mother', cm: 163, source: 'measured' });
  await setParentHeight(db, id, { who: 'father', cm: 178, source: 'measured' });
  for (const [monthsAgo, cm] of HEIGHTS) {
    const d = new Date(); d.setMonth(d.getMonth() - monthsAgo); d.setHours(8, 0, 0, 0);
    await addMeasurement(db, id, { takenAt: localStamp(d), heightCm: cm, weightKg: monthsAgo === 0 ? 52 : null });
  }
  for (let back = 9; back >= 0; back--) {
    const day = addDays(today, -back);
    await setSleep(db, id, { day, bedtime: '22:00', wake: back % 3 === 0 ? '06:30' : '07:00', hours: back % 3 === 0 ? 8.5 : 9 });
    await setActivity(db, id, { day, minutes: back % 2 === 0 ? 60 : 45, boneStrengthening: back % 2 === 0 });
    if (back % 2 === 0) await completeRoutine(db, id, day, back % 4 === 0 ? 'jumps' : 'posture');
    for (const [meal, hour, foods] of MEALS) {
      if (back === 0 && meal === 'dinner') continue; // today is still in progress
      for (const text of foods) {
        const food = (await searchFoods(text, 1))[0];
        if (!food) continue;
        const portions = await getPortions(food.id);
        const portion = portions.find((p) => p.isDefault) ?? portions[0];
        if (!portion) continue;
        const at = new Date(`${day}T${String(hour).padStart(2, '0')}:10:00`);
        await addFoodLog(db, id, { ...foodEntry(food, { portion, quantity: 1, amount: 'Usual amount' }, meal, at), day });
      }
    }
    if (back > 0) await setDayReview(db, id, day, true, `${day}T20:30:00`);
  }
  await setSetting(db, 'active_profile', String(id));
  await setSetting(db, 'onboarded', '1');
  await setSetting(db, 'preview_unlock', '1');
}
