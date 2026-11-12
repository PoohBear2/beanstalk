import { ASSUMED, PUBLISHED } from './assumptions';
import { Z90 } from './normal';

/** Growth still expected after first period: mean and 90% upper bound, cm. */
export function remainingAfterMenarche(menarcheAgeYears: number, ageYears: number): { meanCm: number; highCm: number } {
  const p = PUBLISHED.postMenarche;
  const group = menarcheAgeYears < p.early.maxAge ? p.early : menarcheAgeYears > p.late.minAge ? p.late : p.typical;
  const years = Math.max(0, ageYears - menarcheAgeYears);
  const firstYearShare = p.firstYearMean / p.typical.mean;
  let done: number;
  if (years <= 1) done = firstYearShare * years;
  else if (years >= p.yearsToPlateau) done = 1;
  else done = ASSUMED.postMenarcheLinearAfterYear1 ? firstYearShare + (1 - firstYearShare) * ((years - 1) / (p.yearsToPlateau - 1)) : 1;
  const left = 1 - done;
  return { meanCm: group.mean * left, highCm: (group.mean + Z90 * group.sd) * left };
}
