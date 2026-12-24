import { normalCdf, predictAdultHeight, type PredictInput, type Prediction } from '@beanstalk/engine';

/** z for a two-sided 90% range. */
const Z90 = 1.6448536269514722;

/** How much of the most-likely adult height is already there, 0–100. */
export function percentGrown(nowCm: number, p: Prediction): number {
  if (p.pointCm <= 0) return 0;
  return Math.min(100, Math.max(0, (nowCm / p.pointCm) * 100));
}

/**
 * Chance of ending up at or above a goal height, 0–1, read off the same 9-in-10 range the estimate shows.
 * A goal already reached is certain. It is a reading of the range, not a second prediction.
 */
export function chanceOfReaching(goalCm: number, nowCm: number, p: Prediction): number {
  if (goalCm <= nowCm) return 1;
  const sd = (p.highCm - p.lowCm) / (2 * Z90);
  if (sd <= 0.01) return goalCm <= p.pointCm ? 1 : 0;
  return 1 - normalCdf((goalCm - p.pointCm) / sd);
}

export type ChanceWord = 'Very likely' | 'Likely' | 'Could go either way' | 'Unlikely' | 'Very unlikely';
export function chanceWord(chance: number): ChanceWord {
  if (chance >= 0.8) return 'Very likely';
  if (chance >= 0.6) return 'Likely';
  if (chance >= 0.4) return 'Could go either way';
  if (chance >= 0.05) return 'Unlikely'; // below this chanceInTen says "less than 1 in 10"
  return 'Very unlikely';
}
/** A chance as "about N in 10", never 0 or 10 unless it truly is settled. */
export function chanceInTen(chance: number): string {
  if (chance >= 0.995) return '10 in 10';
  if (chance <= 0.005) return 'less than 1 in 10';
  const n = Math.round(chance * 10);
  return n <= 0 ? 'less than 1 in 10' : n >= 10 ? 'more than 9 in 10' : `about ${n} in 10`;
}

export interface Point { ageYears: number; heightCm: number }
/** Height gained since the first measurement; null with fewer than two. */
export function gainSinceStart(points: readonly Point[]): number | null {
  if (points.length < 2) return null;
  return points[points.length - 1]!.heightCm - points[0]!.heightCm;
}
/** Height gained over the last `years`, against the latest measurement at least that old; null when there is none. */
export function gainOver(points: readonly Point[], years: number): number | null {
  const latest = points[points.length - 1];
  if (!latest) return null;
  const before = [...points].reverse().find((p) => p.ageYears <= latest.ageYears - years);
  return before ? latest.heightCm - before.heightCm : null;
}

/** The estimate with some inputs changed: the "what if" view. Never stored. */
export function whatIf(input: PredictInput, patch: { heightCm?: number; motherCm?: number; fatherCm?: number }): Prediction | null {
  return predictAdultHeight({
    ...input,
    heightCm: patch.heightCm ?? input.heightCm,
    mother: patch.motherCm !== undefined ? { cm: patch.motherCm, source: input.mother?.source ?? 'reported' } : input.mother,
    father: patch.fatherCm !== undefined ? { cm: patch.fatherCm, source: input.father?.source ?? 'reported' } : input.father,
  });
}

export const goalKey = (profileId: number): string => `goal_cm_${profileId}`;
export function parseGoal(raw: string | null): number | null {
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) && n >= 45 && n <= 230 ? n : null;
}
