import { KR_COEFFICIENTS, type KrRow } from './data/krCoefficients';
import { cmToIn, inToCm, kgToLb } from './units';
import type { Sex } from './types';

export const KR_MIN_AGE = 4;
export const KR_MAX_AGE = 17.5;

/** Coefficients at an age, linear between half-year rows; clamped to 4.0-17.5. */
export function krCoefficients(sex: Sex, ageYears: number): { intercept: number; height: number; weight: number; midParent: number } {
  const rows = KR_COEFFICIENTS[sex];
  const age = Math.min(Math.max(ageYears, KR_MIN_AGE), KR_MAX_AGE);
  let hi = rows.findIndex((r) => r[0] >= age);
  if (hi <= 0) hi = 1;
  const a = rows[hi - 1] as KrRow;
  const b = rows[hi] as KrRow;
  const f = (age - a[0]) / (b[0] - a[0]);
  const mix = (i: 1 | 2 | 3 | 4) => a[i] + f * (b[i] - a[i]);
  return { intercept: mix(1), height: mix(2), weight: mix(3), midParent: mix(4) };
}

/** Khamis-Roche predicted adult stature, cm. Mid-parent is the plain mean of both parents. */
export function khamisRoche(sex: Sex, ageYears: number, heightCm: number, weightKg: number, midParentCm: number): number {
  const c = krCoefficients(sex, ageYears);
  return inToCm(c.intercept + c.height * cmToIn(heightCm) + c.weight * kgToLb(weightKg) + c.midParent * cmToIn(midParentCm));
}
