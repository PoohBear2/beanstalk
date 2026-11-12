import { afterAll, describe, expect, it } from 'vitest';
import { parseFoodPhrase } from '@beanstalk/nutrition';
import { getPortions, searchFoods } from './foodQueries';
import { shownPortions } from './portions';
import { hasFoodsDb, openTestFoodDb } from './testDb';
import type { FoodPortion } from './types';
import { guessPortion } from './voiceMatch';

const p = (description: string, grams: number, isDefault = false): FoodPortion => ({ description, grams, isDefault });
const egg = [p('Quantity not specified', 50, true), p('1 egg', 50), p('1 cup', 135)];
const bread = [p('Quantity not specified', 25, true), p('1 small or thin/very thin slice', 22), p('1 medium or regular slice', 25), p('1 cup', 40)];
const apple = [p('Quantity not specified', 200, true), p('1 small', 165), p('1 medium', 200), p('1 slice', 25), p('1 cup', 125)];
const chicken = [p('Quantity not specified', 120, true), p('1 cup, cooked, diced', 135), p('1 breast', 120), p('1 oz, cooked', 28.35)];
const milk = [p('Quantity not specified', 244, true), p('1 cup', 244), p('1 fl oz', 30.5)];

describe('guessPortion', () => {
  it('uses a portion named after the food', () => expect(guessPortion({ quantity: 2, food: 'eggs' }, egg)).toEqual({ index: 1, quantity: 2, grams: null }));
  it('uses the named unit', () => {
    expect(guessPortion({ quantity: 1, unit: 'slice', food: 'toast' }, bread)).toEqual({ index: 2, quantity: 1, grams: null });
    expect(guessPortion({ quantity: 1.5, unit: 'cup', food: 'milk' }, milk)).toEqual({ index: 1, quantity: 1.5, grams: null });
    expect(guessPortion({ quantity: 1, unit: 'glass', food: 'milk' }, milk).index).toBe(1);
  });
  it('takes a weight as grams', () => {
    expect(guessPortion({ quantity: 200, unit: 'g', food: 'rice' }, milk)).toEqual({ index: 0, quantity: 1, grams: 200 });
    expect(guessPortion({ quantity: 4, unit: 'oz', food: 'chicken' }, chicken)).toEqual({ index: 3, quantity: 4, grams: null });
    expect(guessPortion({ quantity: 4, unit: 'oz', food: 'apple' }, apple)).toEqual({ index: 0, quantity: 1, grams: 113 });
  });
  it('uses "1 medium" for a count of a food with sizes, the usual amount for one', () => {
    expect(guessPortion({ quantity: 2, food: 'apples' }, apple)).toEqual({ index: 2, quantity: 2, grams: null });
    expect(guessPortion({ quantity: 1, food: 'apple' }, apple)).toEqual({ index: 0, quantity: 1, grams: null });
  });
  it('falls back to the usual amount', () => {
    expect(guessPortion({ quantity: 1, unit: 'scoop', food: 'rice' }, milk)).toEqual({ index: 0, quantity: 1, grams: null });
    expect(guessPortion({ quantity: 1, unit: 'serving', food: 'rice' }, milk).index).toBe(0);
    expect(guessPortion({ quantity: 1, food: '' }, [p('1 cup', 240)])).toEqual({ index: 0, quantity: 1, grams: null });
  });
  it('rounds to halves and keeps quantities in range', () => {
    expect(guessPortion({ quantity: 1 / 3, unit: 'cup', food: 'rice' }, milk).quantity).toBe(0.5);
    expect(guessPortion({ quantity: 500, food: 'eggs' }, egg).quantity).toBe(20);
    expect(guessPortion({ quantity: Number.NaN, food: 'eggs' }, egg).quantity).toBe(1);
  });
});

describe.skipIf(!hasFoodsDb)('a spoken phrase, end to end', () => {
  const db = openTestFoodDb();
  afterAll(() => db.close());
  it('"two eggs and a slice of toast" becomes two foods with portions', async () => {
    const parsed = parseFoodPhrase('two eggs and a slice of toast');
    const out = [];
    for (const item of parsed) {
      const food = (await searchFoods(db, item.food, 1))[0]!;
      const portions = shownPortions(await getPortions(db, food.id));
      const guess = guessPortion(item, portions);
      out.push([food.description, portions[guess.index]!.description, guess.quantity]);
    }
    expect(out[0]).toEqual(['Egg, whole, cooked, NS as to cooking method', '1 egg', 2]);
    expect(out[1]![0]).toMatch(/^Bread, .*toasted/);
    expect(out[1]![1]).toMatch(/slice/);
    expect(out[1]![2]).toBe(1);
  });
});
