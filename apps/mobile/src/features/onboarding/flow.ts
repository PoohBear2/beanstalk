import { heightAtZ, predictAdultHeight, type PredictInput, type Prediction, type Puberty, type Sex } from '@beanstalk/engine';

export type StepId =
  | 'welcome' | 'who' | 'name' | 'birth' | 'sex' | 'height' | 'weight'
  | 'mother' | 'father' | 'puberty' | 'period' | 'sleep' | 'activity' | 'percentile';

export interface ParentAnswer { cm: number | null; source: 'measured' | 'reported' }
export interface Answers {
  who?: 'self' | 'child';
  name?: string;
  dob?: string;            // YYYY-MM-DD
  sex?: Sex;
  heightCm?: number;
  weightKg?: number;
  mother?: ParentAnswer;   // cm null = "I don't know"
  father?: ParentAnswer;
  puberty?: Puberty;
  hadPeriod?: boolean;
  periodAgeYears?: number;
  sleepHours?: number;
  activeDays?: number;
}

/** The youngest person who may set the app up for themselves. Younger children are added by a parent. */
export const SELF_MIN_AGE = 13;
export const LIMITS = { heightCm: [45, 230], weightKg: [2, 250], parentCm: [120, 230], periodAge: [7, 18], sleep: [3, 14], activeDays: [0, 7] } as const;

export function ageOn(dob: string, today: string): number {
  return (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dob}T00:00:00Z`)) / (365.25 * 24 * 3600 * 1000);
}
export function validDob(dob: string | undefined, today: string): dob is string {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  const t = Date.parse(`${dob}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== dob) return false;
  const age = ageOn(dob, today);
  return age >= 0 && age < 100;
}
/** Whole birthdays passed, by the calendar (a child born on 12 Nov is 13 on 12 Nov). */
export function birthdaysPassed(dob: string, today: string): number {
  const [y, m, d] = dob.split('-').map(Number) as [number, number, number];
  const [ty, tm, td] = today.split('-').map(Number) as [number, number, number];
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}
/** True when someone under 13 is trying to set the app up for themselves. */
export function blockedByAge(a: Answers, today: string): boolean {
  return a.who === 'self' && validDob(a.dob, today) && birthdaysPassed(a.dob, today) < SELF_MIN_AGE;
}

/** Steps in order for these answers. Later steps appear as earlier answers make them relevant. */
export function steps(a: Answers): StepId[] {
  const list: StepId[] = ['welcome', 'who'];
  if (a.who === 'child') list.push('name');
  list.push('birth', 'sex', 'height', 'weight', 'mother', 'father', 'puberty');
  if (a.sex === 'female' && a.puberty && a.puberty !== 'not_started') list.push('period');
  list.push('sleep', 'activity', 'percentile');
  return list;
}

const within = (v: number | undefined | null, [lo, hi]: readonly [number, number]) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

export function canContinue(step: StepId, a: Answers, today: string): boolean {
  switch (step) {
    case 'welcome': return true;
    case 'who': return !!a.who;
    case 'name': return !!a.name && a.name.trim().length > 0;
    case 'birth': return validDob(a.dob, today) && !blockedByAge(a, today);
    case 'sex': return !!a.sex;
    case 'height': return within(a.heightCm, LIMITS.heightCm);
    case 'weight': return within(a.weightKg, LIMITS.weightKg);
    case 'mother': return !!a.mother && (a.mother.cm === null || within(a.mother.cm, LIMITS.parentCm));
    case 'father': return !!a.father && (a.father.cm === null || within(a.father.cm, LIMITS.parentCm));
    case 'puberty': return !!a.puberty;
    case 'period': return a.hadPeriod === false || (a.hadPeriod === true && within(a.periodAgeYears, LIMITS.periodAge));
    case 'sleep': return within(a.sleepHours, LIMITS.sleep);
    case 'activity': return within(a.activeDays, LIMITS.activeDays);
    case 'percentile': return true;
  }
}

/** Engine input from whatever has been answered so far; null until sex, birth date and height are known. */
export function toPredictInput(a: Answers, today: string): PredictInput | null {
  if (!a.sex || !validDob(a.dob, today) || a.heightCm === undefined) return null;
  const parent = (p?: ParentAnswer) => (p && p.cm !== null ? { cm: p.cm, source: p.source } : undefined);
  return {
    sex: a.sex,
    ageYears: ageOn(a.dob, today),
    heightCm: a.heightCm,
    weightKg: a.weightKg,
    mother: parent(a.mother),
    father: parent(a.father),
    puberty: a.puberty,
    menarcheAgeYears: a.sex === 'female' && a.hadPeriod ? a.periodAgeYears : undefined,
  };
}

export function predictionSoFar(a: Answers, today: string): Prediction | null {
  const input = toPredictInput(a, today);
  return input ? predictAdultHeight(input) : null;
}

/**
 * How much of the starting uncertainty is left, 1 (nothing known but sex) down towards 0.
 * Drives the narrowing bar; it carries no heights, so nothing is revealed before unlock.
 */
export function uncertaintyLeft(a: Answers, today: string): number {
  if (!a.sex) return 1;
  const full = heightAtZ(a.sex, 20, 1.881) - heightAtZ(a.sex, 20, -1.881); // 3rd to 97th percentile adult
  const p = predictionSoFar(a, today);
  if (!p) return 1;
  return Math.min(1, Math.max(0.05, (p.highCm - p.lowCm) / full));
}
