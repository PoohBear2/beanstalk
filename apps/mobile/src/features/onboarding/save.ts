import { addMeasurement, createProfile, setParentHeight, setSetting, type Db } from '@beanstalk/db';
import { ageOn, type Answers } from './flow';

/** Writes a finished quiz as a profile with its first measurement. Returns the profile id. */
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
  await setSetting(db, 'active_profile', String(id));
  if (a.sleepHours !== undefined) await setSetting(db, `usual_sleep_${id}`, String(a.sleepHours));
  if (a.activeDays !== undefined) await setSetting(db, `usual_active_days_${id}`, String(a.activeDays));
  return id;
}

/** Age at first period in years, back from a stored date. */
export function menarcheAge(dob: string, menarcheDate: string | null): number | undefined {
  return menarcheDate ? ageOn(dob, menarcheDate) : undefined;
}
