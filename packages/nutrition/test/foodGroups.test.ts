import { describe, expect, it } from 'vitest';
import { foodGroupProgress, foodGroupTargets, itemFoodGroupAmount } from '../src/foodGroups';

describe('foodGroupTargets', () => {
  it('gives the pattern the Guidelines assess for each age-sex group', () => {
    expect(foodGroupTargets('female', 15)).toEqual({ fruit: 1.5, vegetables: 2.5, grains: 6, protein: 5, dairy: 3 });
    expect(foodGroupTargets('male', 15)).toEqual({ fruit: 2, vegetables: 3, grains: 7, protein: 6, dairy: 3 });
    expect(foodGroupTargets('female', 6)).toEqual({ fruit: 1, vegetables: 1.5, grains: 4, protein: 3, dairy: 2.5 });
    expect(foodGroupTargets('male', 6)).toEqual({ fruit: 1.5, vegetables: 1.5, grains: 5, protein: 4, dairy: 2.5 });
    expect(foodGroupTargets('male', 11)).toEqual({ fruit: 1.5, vegetables: 2.5, grains: 6, protein: 5, dairy: 3 });
    expect(foodGroupTargets('female', 25)).toEqual({ fruit: 2, vegetables: 2.5, grains: 6, protein: 5.5, dairy: 3 });
    expect(foodGroupTargets('male', 40)).toEqual({ fruit: 2, vegetables: 3, grains: 7, protein: 6, dairy: 3 });
  });
  it('keeps dairy at 3 cups from 9 to 18', () => {
    for (const age of [9, 12, 14, 18]) {
      expect(foodGroupTargets('female', age)!.dairy).toBe(3);
      expect(foodGroupTargets('male', age)!.dairy).toBe(3);
    }
  });
  it('returns null outside 4-50', () => {
    expect(foodGroupTargets('male', 2)).toBeNull();
  });
});

describe('itemFoodGroupAmount', () => {
  it('scales the per-100 g contribution to the grams eaten', () => {
    expect(itemFoodGroupAmount({ grams: 245, per100g: {}, foodGroup: { group: 'dairy', eqPer100g: 100 / 245 } })).toEqual({
      group: 'dairy',
      amount: 1,
    });
  });
  it('is null for a food with no group, no grams or a bad number', () => {
    expect(itemFoodGroupAmount({ grams: 100, per100g: {} })).toBeNull();
    expect(itemFoodGroupAmount({ grams: 100, per100g: {}, foodGroup: null })).toBeNull();
    expect(itemFoodGroupAmount({ grams: 0, per100g: {}, foodGroup: { group: 'fruit', eqPer100g: 1 } })).toBeNull();
    expect(itemFoodGroupAmount({ grams: -5, per100g: {}, foodGroup: { group: 'fruit', eqPer100g: 1 } })).toBeNull();
    expect(itemFoodGroupAmount({ grams: 50, per100g: {}, foodGroup: { group: 'fruit', eqPer100g: Number.NaN } })).toBeNull();
  });
});

describe('foodGroupProgress', () => {
  const targets = foodGroupTargets('female', 15)!;
  it('adds items up by group and reports the share of the target', () => {
    const p = foodGroupProgress(
      [
        { grams: 490, per100g: {}, foodGroup: { group: 'dairy', eqPer100g: 100 / 245 } },
        { grams: 150, per100g: {}, foodGroup: { group: 'fruit', eqPer100g: 100 / 150 } },
        { grams: 56.7, per100g: {}, foodGroup: { group: 'grains', eqPer100g: 100 / 28.35 } },
        { grams: 30, per100g: {} },
      ],
      targets,
    );
    expect(p.dairy.amount).toBeCloseTo(2, 6);
    expect(p.dairy.target).toBe(3);
    expect(p.dairy.fraction).toBeCloseTo(2 / 3, 6);
    expect(p.fruit.amount).toBeCloseTo(1, 6);
    expect(p.grains.amount).toBeCloseTo(2, 6);
    expect(p.vegetables).toEqual({ amount: 0, target: 2.5, fraction: 0 });
    expect(p.protein.amount).toBe(0);
  });
  it('stops the fraction at 1 so more is never shown as better', () => {
    const p = foodGroupProgress([{ grams: 2000, per100g: {}, foodGroup: { group: 'dairy', eqPer100g: 100 / 245 } }], targets);
    expect(p.dairy.fraction).toBe(1);
    expect(p.dairy.amount).toBeGreaterThan(3);
  });
  it('carries no rating or verdict', () => {
    const p = foodGroupProgress([], targets);
    for (const g of Object.values(p)) expect(Object.keys(g).sort()).toEqual(['amount', 'fraction', 'target']);
  });
});
