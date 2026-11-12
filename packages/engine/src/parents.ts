import { PUBLISHED } from './assumptions';
import { cmToIn, inToCm } from './units';
import type { ParentHeight, Sex } from './types';

/** Parent height to use: measured as is, reported corrected with Epstein 1995. */
export function correctedParentCm(who: 'mother' | 'father', h: ParentHeight): number {
  if (h.source === 'measured') return h.cm;
  const { a, b } = PUBLISHED.epstein[who];
  return inToCm(a + b * cmToIn(h.cm));
}

/** Tanner mid-parental target height and its band. */
export function midParentalTarget(sex: Sex, motherCm: number, fatherCm: number): { targetCm: number; lowCm: number; highCm: number } {
  const offset = sex === 'male' ? PUBLISHED.midParentalSexOffsetCm : -PUBLISHED.midParentalSexOffsetCm;
  const targetCm = (motherCm + fatherCm + offset) / 2;
  return { targetCm, lowCm: targetCm - PUBLISHED.midParentalBandCm, highCm: targetCm + PUBLISHED.midParentalBandCm };
}
