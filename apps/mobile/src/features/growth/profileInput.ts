import type { MeasurementRow, ParentHeightRow, Profile } from '@beanstalk/db';
import { heightVelocity, predictAdultHeight, redFlags, type PredictInput, type Prediction, type RedFlag } from '@beanstalk/engine';

const YEAR_MS = 365.25 * 24 * 3600 * 1000;
export function ageAt(dob: string, stamp: string): number {
  return (Date.parse(`${stamp.slice(0, 10)}T00:00:00Z`) - Date.parse(`${dob}T00:00:00Z`)) / YEAR_MS;
}

export interface GrowthView {
  input: PredictInput | null;
  prediction: Prediction | null;
  velocity: { cmPerYear: number; intervalYears: number } | null;
  flags: RedFlag[];
  points: { ageYears: number; heightCm: number }[];
}

/**
 * Everything the growth screens show for one profile, from what is stored.
 * Height is the mean of the latest day's entries; weight is the most recent one recorded.
 */
export function growthView(profile: Profile, parents: { mother?: ParentHeightRow; father?: ParentHeightRow }, measurements: readonly MeasurementRow[], today: string): GrowthView {
  const byDay = new Map<string, number[]>();
  for (const m of measurements) {
    const day = m.takenAt.slice(0, 10);
    byDay.set(day, [...(byDay.get(day) ?? []), m.heightCm]);
  }
  const points = [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, hs]) => ({ ageYears: ageAt(profile.dob, day), heightCm: hs.reduce((s, h) => s + h, 0) / hs.length }));
  const latest = points[points.length - 1];
  if (!latest) return { input: null, prediction: null, velocity: null, flags: [], points };
  const weight = [...measurements].reverse().find((m) => m.weightKg !== null)?.weightKg ?? undefined;
  const input: PredictInput = {
    sex: profile.sex,
    ageYears: ageAt(profile.dob, today),
    heightCm: latest.heightCm,
    weightKg: weight,
    mother: parents.mother && { cm: parents.mother.cm, source: parents.mother.source },
    father: parents.father && { cm: parents.father.cm, source: parents.father.source },
    puberty: profile.puberty ?? undefined,
    menarcheAgeYears: profile.sex === 'female' && profile.menarcheDate ? ageAt(profile.dob, profile.menarcheDate) : undefined,
  };
  const velocity = heightVelocity(points);
  return { input, prediction: predictAdultHeight(input), velocity, flags: redFlags(input, velocity?.cmPerYear), points };
}
