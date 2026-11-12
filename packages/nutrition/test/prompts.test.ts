import { describe, expect, it } from 'vitest';
import { ADDITION_OPTIONS, FORGOTTEN_FOODS, GAP_MINUTES, eveningReview, findGaps, mealPrompts } from '../src/prompts';

const TOAST = 4202; // yeast breads
const EGGS = 2502;
const BUTTER = 8002;
const CHEESE = 1602;
const MILK = 1004;
const JUICE = 7002;
const WATER = 7702;
const PASTA = 4004;
const SAUCE = 8410;
const BROCCOLI = 6407;
const POTATO = 6802;
const PIZZA = 3602;
const CANDY = 5702;
const APPLE = 6002;
const item = (wweiaCategory: number | null) => ({ wweiaCategory });

describe('mealPrompts', () => {
  it('asks about additions and a drink after plain toast', () => {
    expect(mealPrompts([item(TOAST)])).toEqual({ askAdditions: true, additionOptions: ['butter', 'oil', 'sauce', 'cheese'], askDrink: true });
  });
  it('does not ask about additions once a fat, sauce or cheese is in the meal', () => {
    expect(mealPrompts([item(TOAST), item(BUTTER)]).askAdditions).toBe(false);
    expect(mealPrompts([item(PASTA), item(SAUCE)]).askAdditions).toBe(false);
    expect(mealPrompts([item(BROCCOLI), item(CHEESE)]).askAdditions).toBe(false);
  });
  it('asks for the foods that often carry something: eggs, pasta, vegetables, potatoes', () => {
    for (const c of [EGGS, PASTA, BROCCOLI, POTATO]) expect(mealPrompts([item(c)]).askAdditions, String(c)).toBe(true);
  });
  it('does not ask about additions for foods that come complete', () => {
    for (const c of [PIZZA, CANDY, APPLE, MILK]) expect(mealPrompts([item(c)]).askAdditions, String(c)).toBe(false);
  });
  it('does not ask about a drink when one is logged', () => {
    expect(mealPrompts([item(TOAST), item(MILK)]).askDrink).toBe(false);
    expect(mealPrompts([item(PIZZA), item(WATER)]).askDrink).toBe(false);
    expect(mealPrompts([item(EGGS), item(JUICE)]).askDrink).toBe(false);
  });
  it('does not ask about a drink when the meal is only a drink, or empty', () => {
    expect(mealPrompts([item(MILK)])).toEqual({ askAdditions: false, additionOptions: ADDITION_OPTIONS, askDrink: false });
    expect(mealPrompts([])).toEqual({ askAdditions: false, additionOptions: ADDITION_OPTIONS, askDrink: false });
  });
  it('asks about a drink, not additions, for a food with no category', () => {
    expect(mealPrompts([item(null)])).toEqual({ askAdditions: false, additionOptions: ADDITION_OPTIONS, askDrink: true });
  });
});

describe('findGaps', () => {
  const h = (hours: number) => hours * 60;
  it('uses a 3-hour gap', () => {
    expect(GAP_MINUTES).toBe(180);
  });
  it('finds gaps of 3 hours or more between eating occasions', () => {
    expect(findGaps({ wakeMinute: h(7), reviewMinute: h(21), occasionMinutes: [h(8), h(12), h(14), h(19)] })).toEqual([
      { fromMinute: h(8), toMinute: h(12), kind: 'between' },
      { fromMinute: h(14), toMinute: h(19), kind: 'between' },
    ]);
  });
  it('counts exactly 3 hours and not a minute less', () => {
    expect(findGaps({ wakeMinute: h(8), reviewMinute: h(13), occasionMinutes: [h(9), h(12)] })).toEqual([{ fromMinute: h(9), toMinute: h(12), kind: 'between' }]);
    expect(findGaps({ wakeMinute: h(8), reviewMinute: h(13), occasionMinutes: [h(9), h(12) - 1] })).toEqual([]);
  });
  it('includes waking to the first occasion and the last occasion to the review', () => {
    expect(findGaps({ wakeMinute: h(7), reviewMinute: h(21), occasionMinutes: [h(12), h(13)] })).toEqual([
      { fromMinute: h(7), toMinute: h(12), kind: 'after_waking' },
      { fromMinute: h(13), toMinute: h(21), kind: 'before_review' },
    ]);
  });
  it('is one whole-day gap when nothing was logged', () => {
    expect(findGaps({ wakeMinute: h(7), reviewMinute: h(20), occasionMinutes: [] })).toEqual([{ fromMinute: h(7), toMinute: h(20), kind: 'nothing_logged' }]);
    expect(findGaps({ wakeMinute: h(19), reviewMinute: h(20), occasionMinutes: [] })).toEqual([]);
  });
  it('sorts occasions, drops repeats and ignores ones outside waking hours', () => {
    expect(findGaps({ wakeMinute: h(7), reviewMinute: h(21), occasionMinutes: [h(19), h(8), h(8), h(3), h(23), Number.NaN, h(12)] })).toEqual([
      { fromMinute: h(8), toMinute: h(12), kind: 'between' },
      { fromMinute: h(12), toMinute: h(19), kind: 'between' },
    ]);
  });
  it('is empty when the review is not after waking', () => {
    expect(findGaps({ wakeMinute: h(9), reviewMinute: h(9), occasionMinutes: [] })).toEqual([]);
    expect(findGaps({ wakeMinute: h(9), reviewMinute: h(8), occasionMinutes: [h(8)] })).toEqual([]);
  });
});

describe('eveningReview', () => {
  it('returns the gaps and the forgotten-food probes', () => {
    const r = eveningReview({ wakeMinute: 420, reviewMinute: 1260, occasionMinutes: [480, 720, 780, 1140] });
    expect(r.gaps).toHaveLength(2);
    expect(r.probes).toEqual(['snacks', 'fruit', 'vegetables', 'cheese', 'milk', 'juice', 'water', 'sweets']);
    expect(r.probes).toEqual(FORGOTTEN_FOODS);
  });
  it('asks the probes even with no gaps', () => {
    const r = eveningReview({ wakeMinute: 420, reviewMinute: 600, occasionMinutes: [480] });
    expect(r.gaps).toEqual([]);
    expect(r.probes).toHaveLength(8);
  });
});
