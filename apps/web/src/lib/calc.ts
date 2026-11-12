/**
 * What the free website works out. Everything here is the engine's CDC and Tanner maths.
 * The Khamis-Roche prediction is the paid result in the app and is never run here.
 */
import {
  ASSUMED,
  PUBLISHED,
  RED_FLAG_LIMITS,
  heightAtZ,
  heightPercentile,
  heightZ,
  midParentalTarget,
  percentileProjection,
  remainingAfterMenarche,
  type Sex,
} from '@beanstalk/engine';

export type { Sex };

export const CHART_MIN_AGE = 2;
export const CHART_MAX_AGE = 20;
/** Two-sided 90% interval: 1.645 standard errors each side. */
export const Z90 = 1.6448536269514722;
const ADULT_AGE = 18;

export interface PercentileResult { percentile: number; z: number; medianCm: number; belowMinus2Sd: boolean }

export function percentileNow(sex: Sex, ageYears: number, heightCm: number): PercentileResult {
  const z = heightZ(sex, ageYears, heightCm);
  return {
    percentile: heightPercentile(sex, ageYears, heightCm),
    z,
    medianCm: heightAtZ(sex, ageYears, 0),
    belowMinus2Sd: z < RED_FLAG_LIMITS.shortZ,
  };
}

export interface ProjectionResult {
  /** 18 or older: treated as at or near adult height, no projection. */
  adult: boolean;
  pointCm: number;
  lowCm: number;
  highCm: number;
  /** Range was widened because puberty timing is uncertain at this age. */
  widened: boolean;
}

/**
 * Adult height if the child stays on today's CDC percentile, with a 90% range from the
 * Cole & Wright standard error. Same rule as the engine's projection path: wider in the
 * likely puberty years, and never below today's height.
 */
export function projectionRange(sex: Sex, ageYears: number, heightCm: number): ProjectionResult {
  if (ageYears >= ADULT_AGE) return { adult: true, pointCm: heightCm, lowCm: heightCm, highCm: heightCm, widened: false };
  const [from, to] = ASSUMED.pubertyLikelyAges[sex];
  const widened = ageYears >= from && ageYears < to;
  const half = Z90 * PUBLISHED.projectionSeCm * (widened ? ASSUMED.pubertyWidening : 1);
  const raw = percentileProjection(sex, ageYears, heightCm);
  const lowCm = Math.max(raw - half, heightCm);
  const highCm = Math.max(raw + half, lowCm);
  return { adult: false, pointCm: Math.min(Math.max(raw, lowCm), highCm), lowCm, highCm, widened };
}

export interface FamilyResult { targetCm: number; lowCm: number; highCm: number }

export function familyRange(sex: Sex, motherCm: number, fatherCm: number): FamilyResult {
  return midParentalTarget(sex, motherCm, fatherCm);
}

/** Screening sign: projected more than 10 cm below the mid-parental target. */
export function farBelowFamily(projectedCm: number, targetCm: number): boolean {
  return targetCm - projectedCm > RED_FLAG_LIMITS.belowFamilyCm;
}

export interface MenarcheResult { meanCm: number; highCm: number; adultMeanCm: number; adultHighCm: number; done: boolean }

/** Growth still expected after a first period, and what that makes the adult height. */
export function afterFirstPeriod(menarcheAgeYears: number, ageYears: number, heightCm: number): MenarcheResult {
  const left = remainingAfterMenarche(menarcheAgeYears, ageYears);
  return {
    meanCm: left.meanCm,
    highCm: left.highCm,
    adultMeanCm: heightCm + left.meanCm,
    adultHighCm: heightCm + left.highCm,
    done: ageYears - menarcheAgeYears >= PUBLISHED.postMenarche.yearsToPlateau,
  };
}
