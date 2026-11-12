import { ASSUMED } from './assumptions';
import { heightAtZ, heightZ, LMS_MAX_AGE_YEARS } from './lms';
import type { Sex } from './types';

/** Adult height if the child keeps today's place on the CDC chart. */
export function percentileProjection(sex: Sex, ageYears: number, heightCm: number): number {
  const z = heightZ(sex, ageYears, heightCm) * ASSUMED.projectionZCorrelation;
  return heightAtZ(sex, LMS_MAX_AGE_YEARS, z);
}
