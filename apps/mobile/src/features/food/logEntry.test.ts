import { describe, expect, it } from 'vitest';
import { mealPrompts } from '@beanstalk/nutrition';
import { buildEntry, fdcRefs, foodEntry, per100gFromServing, promptItems, repeatEntry, type EntryFood } from './logEntry';

const milk: EntryFood = { description: 'Milk, NFS', per100g: { protein_g: 3.3, calcium_mg: 125, vitd_ug: 1.1, iron_mg: 0, zinc_mg: 0.4, energy_kcal: 50, fat_g: 2 }, foodGroup: 'dairy', groupEqPer100g: 100 / 244 };
const noon = new Date(2026, 10, 12, 12, 5, 0);

describe('buildEntry', () => {
  it('scales nutrients and the food group to what was eaten', () => {
    const e = buildEntry({ food: milk, portion: { description: '1 cup', grams: 244 }, quantity: 1.5, amount: '1½ × 1 cup', meal: 'lunch', source: 'fndds', ref: '123', now: noon });
    expect(e).toMatchObject({ day: '2026-11-12', meal: 'lunch', eatenAt: '2026-11-12T12:05:00', source: 'fndds', ref: '123', description: 'Milk, NFS', portion: '1½ × 1 cup', grams: 366 });
    expect(e.nutrients.protein_g).toBeCloseTo(12.078, 3);
    expect(e.nutrients.calcium_mg).toBeCloseTo(457.5, 3);
    expect(e.nutrients.iron_mg).toBe(0);
    expect(e.nutrients.fat_g).toBeCloseTo(7.32, 3);
    expect(e.groups).toEqual({ dairy: 1.5 });
  });
  it('leaves out what the source has no value for, instead of storing 0', () => {
    const e = buildEntry({ food: { description: 'Bar', per100g: { protein_g: 10 }, foodGroup: null, groupEqPer100g: null }, portion: { description: '40 g', grams: 40 }, quantity: 1, amount: '40 g', meal: 'snack', source: 'barcode', ref: '0123', now: noon });
    expect(e.nutrients).toEqual({ protein_g: 4 });
    expect(e.groups).toEqual({});
  });
  it('is empty for a broken amount', () => {
    const e = buildEntry({ food: milk, portion: { description: 'x', grams: Number.NaN }, quantity: 1, amount: 'x', meal: 'snack', source: 'fndds', ref: null, now: noon });
    expect(e.grams).toBe(0);
    expect(e.nutrients.protein_g).toBe(0);
    expect(e.groups).toEqual({});
  });
});

describe('repeatEntry', () => {
  it('copies the food and amount to now', () => {
    const first = { id: 9, ...buildEntry({ food: milk, portion: { description: '1 cup', grams: 244 }, quantity: 1, amount: '1 cup', meal: 'breakfast', source: 'fndds', ref: '123', now: new Date(2026, 10, 1, 8, 0, 0) }) };
    const again = repeatEntry(first, 'lunch', noon);
    expect(again).toEqual({ ...first, id: undefined, day: '2026-11-12', meal: 'lunch', eatenAt: '2026-11-12T12:05:00' } as unknown);
    expect('id' in again).toBe(false);
    expect(again.nutrients).not.toBe(first.nutrients);
  });
});

describe('per100gFromServing', () => {
  it('converts a label serving', () => expect(per100gFromServing({ protein_g: 3, calcium_mg: 260 }, 55)).toEqual({ protein_g: (3 * 100) / 55, calcium_mg: (260 * 100) / 55 }));
  it('is empty without a serving weight', () => expect(per100gFromServing({ protein_g: 3 }, 0)).toEqual({}));
});

describe('database foods', () => {
  const food = { ...milk, id: 2, fdcId: 2705385, altNames: null, category: 'Milk', wweiaCode: 1004 };
  it('keeps the FoodData Central id as the reference', () => {
    const e = foodEntry(food, { portion: { description: '1 cup', grams: 244 }, quantity: 1, amount: '1 cup' }, 'breakfast', new Date(2026, 10, 12, 8));
    expect(e).toMatchObject({ source: 'fndds', ref: '2705385', meal: 'breakfast', portion: '1 cup' });
  });
  it('finds the references and categories the meal prompts need', () => {
    const rows = [{ source: 'fndds' as const, ref: '100' }, { source: 'barcode' as const, ref: '3017620422003' }, { source: 'fndds' as const, ref: '100' }, { source: 'label' as const, ref: null }, { source: 'fndds' as const, ref: '200' }];
    expect(fdcRefs(rows)).toEqual([100, 200]);
    const items = promptItems(rows, new Map([['100', 4004], ['200', 7702]]));
    expect(items.map((i) => i.wweiaCategory)).toEqual([4004, null, 4004, null, 7702]);
    expect(mealPrompts(items)).toMatchObject({ askAdditions: true, askDrink: false });
    expect(mealPrompts(promptItems([rows[0]!], new Map([['100', 4004]])))).toMatchObject({ askAdditions: true, askDrink: true });
  });
});
