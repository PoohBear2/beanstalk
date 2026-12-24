import { addMeasurement, createProfile, getSetting, setParentHeight, setSetting, type Db } from '@beanstalk/db';
import { DEFAULT_LOOK, lookKey, parseLook, stageFor, tidyName } from '@/features/buddy/buddy';
import { measureEveryOf, parseReminders, planKey, type ReminderPrefs } from '@/features/habits/plan';
import { goalKey } from '@/features/insights/insights';
import { ageOn, planSoFar, type Answers } from './flow';

/** The reminders chosen in the quiz, laid over any already saved. Nothing is turned on without permission. */
export function remindersFrom(a: Answers, saved: ReminderPrefs): ReminderPrefs {
  const on = a.notify === true;
  return {
    ...saved,
    checkIn: on ? a.checkInTime : saved.checkIn,
    measure: on ? true : saved.measure,
    measureEvery: measureEveryOf(a.measureEvery ?? saved.measureEvery),
    measureTime: a.measureTime ?? saved.measureTime,
  };
}

/**
 * Writes a finished quiz as a profile with its first measurement, and everything set up along the way:
 * the bean and its name, the daily plan the Today tab follows, whether food logging is on, the measure
 * day rhythm and the goal. Nothing in the quiz is asked again in the app. Returns the profile id.
 */
export async function saveAnswers(db: Db, a: Answers, now: string): Promise<number> {
  const today = now.slice(0, 10);
  if (!a.sex || !a.dob || a.heightCm === undefined || !a.who) throw new Error('quiz incomplete');
  let menarcheDate: string | null = null;
  if (a.sex === 'female' && a.hadPeriod && a.periodAgeYears !== undefined) {
    const d = new Date(`${a.dob}T12:00:00`);
    d.setMonth(d.getMonth() + Math.round(a.periodAgeYears * 12));
    menarcheDate = d.toISOString().slice(0, 10);
    if (menarcheDate > today) menarcheDate = today;
  }
  const id = await createProfile(db, {
    name: a.who === 'child' ? (a.name ?? '').trim() : 'Me',
    role: a.who, sex: a.sex, dob: a.dob, puberty: a.puberty ?? null, menarcheDate, createdAt: now,
  });
  await addMeasurement(db, id, { takenAt: now, heightCm: a.heightCm, weightKg: a.weightKg ?? null });
  for (const who of ['mother', 'father'] as const) {
    const p = a[who];
    if (p && p.cm !== null) await setParentHeight(db, id, { who, cm: p.cm, source: p.source });
  }
  // The bean picked in the quiz is this profile's from the first screen on. The first measurement is its first
  // check-in day, so it starts as a sprout already seen: no "it grew" card before anything has happened.
  await setSetting(db, lookKey(id), JSON.stringify(parseLook(JSON.stringify({ ...DEFAULT_LOOK, name: tidyName(a.beanName ?? '').trim(), bean: a.bean, seen: stageFor(1) }))));
  const plan = planSoFar(a, today);
  await setSetting(db, planKey(id), JSON.stringify(plan));
  await setSetting(db, `food_paused_${id}`, plan.habits.includes('food') ? '0' : '1');
  await setSetting(db, 'reminders', JSON.stringify(remindersFrom(a, parseReminders(await getSetting(db, 'reminders')))));
  await setSetting(db, 'active_profile', String(id));
  if (a.goalCm !== undefined) await setSetting(db, goalKey(id), String(a.goalCm));
  return id;
}

/** Age at first period in years, back from a stored date. */
export function menarcheAge(dob: string, menarcheDate: string | null): number | undefined {
  return menarcheDate ? ageOn(dob, menarcheDate) : undefined;
}
