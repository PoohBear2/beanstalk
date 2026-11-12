import { ASSUMED, PUBLISHED } from './assumptions';
import { khamisRoche, KR_MAX_AGE, KR_MIN_AGE } from './khamisRoche';
import { heightPercentile, LMS_MAX_AGE_YEARS, LMS_MIN_AGE_YEARS } from './lms';
import { remainingAfterMenarche } from './menarche';
import { Z90 } from './normal';
import { correctedParentCm, midParentalTarget } from './parents';
import { percentileProjection } from './projection';
import type { Note, PredictInput, Prediction } from './types';

const ADULT_AGE = 18;

function inPubertyWindow(input: PredictInput): boolean {
  if (input.puberty === 'in_progress') return true;
  if (input.puberty) return false;
  const [from, to] = ASSUMED.pubertyLikelyAges[input.sex];
  return input.ageYears >= from && input.ageYears < to;
}

/**
 * Adult-height estimate with a 90% range.
 * Order: adult path (18+, or girls 4+ years after first period) -> Khamis-Roche (4-17.5 with
 * weight and both parents) -> CDC percentile projection (2-20) -> mid-parental target.
 * Returns null when nothing can be said (under 2 with no parent heights).
 */
export function predictAdultHeight(input: PredictInput): Prediction | null {
  const { sex, ageYears, heightCm } = input;
  const notes: Note[] = [];
  const bothParents = input.mother && input.father;
  const motherCm = input.mother ? correctedParentCm('mother', input.mother) : undefined;
  const fatherCm = input.father ? correctedParentCm('father', input.father) : undefined;
  const midParental = bothParents ? midParentalTarget(sex, motherCm as number, fatherCm as number) : undefined;
  const percentileNow =
    ageYears >= LMS_MIN_AGE_YEARS && ageYears <= LMS_MAX_AGE_YEARS ? heightPercentile(sex, ageYears, heightCm) : undefined;
  const base = { coverage: 0.9 as const, percentileNow, midParental };

  const menarche = sex === 'female' && input.menarcheAgeYears !== undefined ? input.menarcheAgeYears : undefined;
  const yearsSinceMenarche = menarche !== undefined ? ageYears - menarche : undefined;

  // Growth complete.
  if (ageYears >= ADULT_AGE || (yearsSinceMenarche !== undefined && yearsSinceMenarche >= PUBLISHED.postMenarche.yearsToPlateau)) {
    let gain = 0;
    if (sex === 'male' && ageYears < ASSUMED.maleGrowthDoneAge) {
      gain = PUBLISHED.maleGainAfter18Cm * ((ASSUMED.maleGrowthDoneAge - Math.max(ageYears, ADULT_AGE)) / (ASSUMED.maleGrowthDoneAge - ADULT_AGE));
    }
    return { ...base, method: 'adult', pointCm: heightCm + gain / 2, lowCm: heightCm, highCm: heightCm + Math.max(gain * 2, ASSUMED.adultToleranceCm), notes: ['at_adult_height'] };
  }

  let method: Prediction['method'];
  let point: number;
  let half: number;

  if (ageYears >= KR_MIN_AGE && input.weightKg !== undefined && bothParents) {
    method = 'khamis-roche';
    point = khamisRoche(sex, ageYears, heightCm, input.weightKg, ((motherCm as number) + (fatherCm as number)) / 2);
    half = PUBLISHED.krHalfWidth90Cm[sex];
    if (ageYears > KR_MAX_AGE) notes.push('outside_validated_ages');
    if (input.mother?.source === 'reported' || input.father?.source === 'reported') {
      half *= ASSUMED.reportedParentWidening;
      notes.push('parents_reported');
    }
  } else if (ageYears >= LMS_MIN_AGE_YEARS) {
    method = 'percentile-projection';
    point = percentileProjection(sex, ageYears, heightCm);
    half = Z90 * PUBLISHED.projectionSeCm;
    if (!bothParents) notes.push('parents_missing');
  } else if (midParental) {
    return { ...base, method: 'mid-parental', pointCm: midParental.targetCm, lowCm: midParental.lowCm, highCm: midParental.highCm, notes };
  } else {
    return null;
  }

  if (inPubertyWindow(input)) {
    half *= ASSUMED.pubertyWidening;
    notes.push('in_puberty_wider');
  }

  let low = point - half;
  let high = point + half;

  if (menarche !== undefined) {
    const left = remainingAfterMenarche(menarche, ageYears);
    high = Math.min(high, heightCm + left.highCm);
    notes.push('menarche_cap');
  }
  // Nobody ends shorter than they are today.
  low = Math.max(low, heightCm);
  high = Math.max(high, low);
  point = Math.min(Math.max(point, low), high);

  return { ...base, method, pointCm: point, lowCm: low, highCm: high, notes };
}
