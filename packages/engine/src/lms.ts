import { STATAGE, type LmsRow } from './data/statage';
import { normalCdf } from './normal';
import type { Sex } from './types';

export const LMS_MIN_AGE_YEARS = 2;
export const LMS_MAX_AGE_YEARS = 20;

export interface Lms { L: number; M: number; S: number }

/** CDC 2000 stature-for-age L, M, S at an age, linear between tabulated months. */
export function statureLms(sex: Sex, ageYears: number): Lms {
  const rows = STATAGE[sex];
  const first = rows[0] as LmsRow;
  const last = rows[rows.length - 1] as LmsRow;
  const months = Math.min(Math.max(ageYears * 12, first[0]), last[0]);
  let hi = rows.findIndex((r) => r[0] >= months);
  if (hi <= 0) hi = 1;
  const a = rows[hi - 1] as LmsRow;
  const b = rows[hi] as LmsRow;
  const f = (months - a[0]) / (b[0] - a[0]);
  return { L: a[1] + f * (b[1] - a[1]), M: a[2] + f * (b[2] - a[2]), S: a[3] + f * (b[3] - a[3]) };
}

/** z = ((X/M)^L - 1) / (L*S); ln(X/M)/S when L is 0. */
export function zFromLms(value: number, { L, M, S }: Lms): number {
  return Math.abs(L) < 1e-9 ? Math.log(value / M) / S : (Math.pow(value / M, L) - 1) / (L * S);
}

export function valueFromLms(z: number, { L, M, S }: Lms): number {
  return Math.abs(L) < 1e-9 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
}

export function heightZ(sex: Sex, ageYears: number, heightCm: number): number {
  return zFromLms(heightCm, statureLms(sex, ageYears));
}

export function heightPercentile(sex: Sex, ageYears: number, heightCm: number): number {
  return 100 * normalCdf(heightZ(sex, ageYears, heightCm));
}

export function heightAtZ(sex: Sex, ageYears: number, z: number): number {
  return valueFromLms(z, statureLms(sex, ageYears));
}
