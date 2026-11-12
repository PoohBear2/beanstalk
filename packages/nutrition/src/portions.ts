import { ASSUMED } from './assumptions';
import { NUTRIENT_KEYS, type NutrientAmounts, type Per100g } from './types';

/** A household portion, as in the food database: "1 cup", "1 slice", "1 egg". */
export interface Portion {
  description: string;
  grams: number;
}

const zero = (): NutrientAmounts => ({ protein_g: 0, calcium_mg: 0, vitd_ug: 0, iron_mg: 0, zinc_mg: 0 });

/** Grams in `quantity` of a portion. 0 for a negative or broken number. */
export function portionGrams(portion: Portion, quantity = 1): number {
  const g = portion.grams * quantity;
  return Number.isFinite(g) && g > 0 ? g : 0;
}

/** Per-100 g values scaled to grams eaten. Missing and null values count as 0. */
export function scaleNutrients(per100g: Per100g, grams: number): NutrientAmounts {
  const out = zero();
  if (!Number.isFinite(grams) || grams <= 0) return out;
  for (const k of NUTRIENT_KEYS) {
    const v = per100g[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[k] = (v * grams) / 100;
  }
  return out;
}

export function nutrientsForPortion(per100g: Per100g, portion: Portion, quantity = 1): NutrientAmounts {
  return scaleNutrients(per100g, portionGrams(portion, quantity));
}

export function sumNutrients(amounts: readonly NutrientAmounts[]): NutrientAmounts {
  const out = zero();
  for (const a of amounts) for (const k of NUTRIENT_KEYS) out[k] += a[k];
  return out;
}

export type HandCueKey = 'palm' | 'fist' | 'cupped_hand' | 'thumb' | 'thumb_tip';
export interface HandCue {
  grams?: number;
  millilitres?: number;
  note: string;
  approximate: true;
}

/** Hand-size cues for judging a portion without a scale. Approximate; figures are ASSUMED (see assumptions.ts). */
export const HAND_CUES: Record<HandCueKey, HandCue> = {
  palm: { ...ASSUMED.handCues.palm, approximate: true },
  fist: { ...ASSUMED.handCues.fist, approximate: true },
  cupped_hand: { ...ASSUMED.handCues.cupped_hand, approximate: true },
  thumb: { ...ASSUMED.handCues.thumb, approximate: true },
  thumb_tip: { ...ASSUMED.handCues.thumb_tip, approximate: true },
};
