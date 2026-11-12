import { heightZ, LMS_MAX_AGE_YEARS, LMS_MIN_AGE_YEARS } from './lms';
import { midParentalTarget, correctedParentCm } from './parents';
import { percentileProjection } from './projection';
import type { PredictInput } from './types';

/** Reasons to show a growth chart to a doctor. Screening prompts, never a diagnosis. */
export type RedFlag =
  | 'short_for_age'          // below -2 SD (AAFP 2015; ISS consensus 2008)
  | 'slow_growth'            // under 5 cm/year from age 5 to puberty (AAFP 2015)
  | 'far_below_family'       // projected more than 10 cm under the mid-parental target (AAFP 2015)
  | 'late_puberty'           // no signs by 13 (girls) / 14 (boys) (Pediatric Endocrine Society)
  | 'early_puberty';         // signs before 8 (girls) / 9 (boys) (Pediatric Endocrine Society)

export const RED_FLAG_LIMITS = {
  shortZ: -2,
  slowCmPerYear: 5,
  slowFromAge: 5,
  belowFamilyCm: 10,
  latePubertyAge: { female: 13, male: 14 },
  earlyPubertyAge: { female: 8, male: 9 },
} as const;

export function redFlags(input: PredictInput, velocityCmPerYear?: number): RedFlag[] {
  const flags: RedFlag[] = [];
  const { sex, ageYears, heightCm, puberty } = input;
  const onChart = ageYears >= LMS_MIN_AGE_YEARS && ageYears <= LMS_MAX_AGE_YEARS;

  if (onChart && heightZ(sex, ageYears, heightCm) < RED_FLAG_LIMITS.shortZ) flags.push('short_for_age');

  if (velocityCmPerYear !== undefined && ageYears >= RED_FLAG_LIMITS.slowFromAge && puberty === 'not_started' && velocityCmPerYear < RED_FLAG_LIMITS.slowCmPerYear) {
    flags.push('slow_growth');
  }

  if (onChart && ageYears < 18 && input.mother && input.father) {
    const target = midParentalTarget(sex, correctedParentCm('mother', input.mother), correctedParentCm('father', input.father)).targetCm;
    if (target - percentileProjection(sex, ageYears, heightCm) > RED_FLAG_LIMITS.belowFamilyCm) flags.push('far_below_family');
  }

  if (puberty === 'not_started' && ageYears >= RED_FLAG_LIMITS.latePubertyAge[sex]) flags.push('late_puberty');
  if (puberty && puberty !== 'not_started' && ageYears < RED_FLAG_LIMITS.earlyPubertyAge[sex]) flags.push('early_puberty');

  return flags;
}
