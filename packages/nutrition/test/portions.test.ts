import { describe, expect, it } from 'vitest';
import { HAND_CUES, nutrientsForPortion, portionGrams, scaleNutrients, sumNutrients } from '../src/portions';

const milk = { protein_g: 3.3, calcium_mg: 120, vitd_ug: 1.1, iron_mg: 0, zinc_mg: 0.4 };

describe('portionGrams', () => {
  it('multiplies the portion by the quantity', () => {
    expect(portionGrams({ description: '1 cup', grams: 244 }, 1.5)).toBeCloseTo(366, 9);
    expect(portionGrams({ description: '1 egg', grams: 50 })).toBe(50);
  });
  it('is 0 for a negative or broken quantity', () => {
    expect(portionGrams({ description: '1 cup', grams: 244 }, -1)).toBe(0);
    expect(portionGrams({ description: '1 cup', grams: 244 }, Number.NaN)).toBe(0);
    expect(portionGrams({ description: 'x', grams: Number.NaN }, 1)).toBe(0);
  });
});

describe('scaleNutrients', () => {
  it('scales per-100 g values to grams', () => {
    const n = scaleNutrients(milk, 244);
    expect(n.protein_g).toBeCloseTo(8.052, 6);
    expect(n.calcium_mg).toBeCloseTo(292.8, 6);
    expect(n.vitd_ug).toBeCloseTo(2.684, 6);
  });
  it('counts missing and null values as 0 and always returns all five', () => {
    expect(scaleNutrients({ protein_g: 10, iron_mg: null }, 50)).toEqual({ protein_g: 5, calcium_mg: 0, vitd_ug: 0, iron_mg: 0, zinc_mg: 0 });
  });
  it('is all zeros for no grams', () => {
    expect(scaleNutrients(milk, 0)).toEqual({ protein_g: 0, calcium_mg: 0, vitd_ug: 0, iron_mg: 0, zinc_mg: 0 });
    expect(scaleNutrients(milk, -20).protein_g).toBe(0);
  });
});

describe('nutrientsForPortion', () => {
  it('is portion x quantity x per-100 g', () => {
    expect(nutrientsForPortion(milk, { description: '1 cup', grams: 244 }, 0.5).calcium_mg).toBeCloseTo(146.4, 6);
  });
});

describe('sumNutrients', () => {
  it('adds amounts', () => {
    expect(sumNutrients([scaleNutrients(milk, 100), scaleNutrients(milk, 100)]).calcium_mg).toBeCloseTo(240, 6);
    expect(sumNutrients([])).toEqual({ protein_g: 0, calcium_mg: 0, vitd_ug: 0, iron_mg: 0, zinc_mg: 0 });
  });
});

describe('HAND_CUES', () => {
  it('has the four hand cues, each marked approximate', () => {
    for (const k of ['palm', 'fist', 'cupped_hand', 'thumb'] as const) {
      expect(HAND_CUES[k].approximate).toBe(true);
      expect((HAND_CUES[k].grams ?? HAND_CUES[k].millilitres)!).toBeGreaterThan(0);
    }
  });
});
