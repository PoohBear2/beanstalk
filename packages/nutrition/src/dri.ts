import { PUBLISHED } from './assumptions';
import type { AgeBand, Sex } from './types';

/**
 * Dietary Reference Intakes (RDAs) for the five growth nutrients, ages 4-50.
 * Sources, per nutrient (values and the reading notes are in assumptions.ts):
 *  protein g/day, calcium, iron, zinc, vitamin D (IU):
 *    Dietary Guidelines for Americans 2020-2025, Table A1-2
 *    https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf
 *    and the National Academies DRI summary tables https://www.nationalacademies.org/read/13050/chapter/24
 *  protein g/kg/day: National Academies DRI for macronutrients (2005)
 *    https://www.nationalacademies.org/read/10490/chapter/12
 *  vitamin D µg: 15 µg = 600 IU, National Academies 2011 (same summary tables).
 */
export interface DailyTargets {
  band: AgeBand;
  /** g/day: g/kg x weight when a weight is given, else the RDA for the reference body weight. */
  protein_g: number;
  proteinBasis: 'per_kg' | 'reference_weight';
  calcium_mg: number;
  vitd_ug: number;
  vitd_iu: number;
  iron_mg: number;
  zinc_mg: number;
}

export const DRI_MIN_AGE_YEARS = 4;
export const DRI_MAX_AGE_YEARS = 51; // exclusive

/** DRI life-stage band: '9-13' means from the 9th birthday up to the 14th. Null outside 4-50. */
export function ageBand(ageYears: number): AgeBand | null {
  if (!(ageYears >= DRI_MIN_AGE_YEARS) || ageYears >= DRI_MAX_AGE_YEARS) return null;
  if (ageYears < 9) return '4-8';
  if (ageYears < 14) return '9-13';
  if (ageYears < 19) return '14-18';
  if (ageYears < 31) return '19-30';
  return '31-50';
}

/** Daily targets for a person, or null when the age is outside 4-50. */
export function dailyTargets(sex: Sex, ageYears: number, weightKg?: number): DailyTargets | null {
  const band = ageBand(ageYears);
  if (band === null) return null;
  const perKg = weightKg !== undefined && Number.isFinite(weightKg) && weightKg > 0;
  return {
    band,
    protein_g: perKg ? PUBLISHED.proteinGPerKg[band] * weightKg : PUBLISHED.proteinGPerDay[sex][band],
    proteinBasis: perKg ? 'per_kg' : 'reference_weight',
    calcium_mg: PUBLISHED.calciumMg[sex][band],
    vitd_ug: PUBLISHED.vitaminDIu / PUBLISHED.vitaminDIuPerUg,
    vitd_iu: PUBLISHED.vitaminDIu,
    iron_mg: PUBLISHED.ironMg[sex][band],
    zinc_mg: PUBLISHED.zincMg[sex][band],
  };
}
