export type Sex = 'male' | 'female';
export type Puberty = 'not_started' | 'in_progress' | 'mostly_done';

export interface ParentHeight {
  cm: number;
  /** 'reported' = told from memory, 'measured' = taken with a tape. */
  source: 'measured' | 'reported';
}

export interface PredictInput {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg?: number;
  mother?: ParentHeight;
  father?: ParentHeight;
  puberty?: Puberty;
  /** Girls only: age at first period, in years. */
  menarcheAgeYears?: number;
}

export type Method = 'khamis-roche' | 'percentile-projection' | 'mid-parental' | 'adult';

export type Note =
  | 'parents_reported'          // parent heights were told from memory; corrected and range widened
  | 'parents_missing'           // no usable parent heights; projection only
  | 'in_puberty_wider'          // range widened because timing of puberty is uncertain
  | 'menarche_cap'              // range tightened with growth-after-first-period data
  | 'at_adult_height'           // growth is essentially complete
  | 'outside_validated_ages';   // method stretched beyond the ages it was built on

export interface Prediction {
  method: Method;
  pointCm: number;
  lowCm: number;
  highCm: number;
  /** Nominal coverage of [lowCm, highCm]. */
  coverage: 0.9;
  notes: Note[];
  /** Height percentile today on CDC 2000, when age is 2-20. */
  percentileNow?: number;
  /** Tanner mid-parental target, when both parents' heights are known. */
  midParental?: { targetCm: number; lowCm: number; highCm: number };
}
