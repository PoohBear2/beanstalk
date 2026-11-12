import { describe, expect, it } from 'vitest';
import { eatenAtFor, isMeal, mealSlotAt, pickMeal } from './mealSlot';

const at = (h: number, m = 0) => new Date(2026, 10, 12, h, m, 5);

describe('mealSlotAt', () => {
  it.each([
    [7, 30, 'breakfast'], [4, 0, 'breakfast'], [10, 29, 'breakfast'], [10, 30, 'snack'],
    [11, 0, 'lunch'], [12, 30, 'lunch'], [14, 29, 'lunch'], [14, 30, 'snack'], [16, 0, 'snack'],
    [17, 0, 'dinner'], [19, 45, 'dinner'], [20, 59, 'dinner'], [21, 0, 'snack'], [23, 30, 'snack'], [2, 0, 'snack'],
  ] as const)('%i:%i is %s', (h, m, meal) => expect(mealSlotAt(h, m)).toBe(meal));
});

describe('pickMeal', () => {
  it('uses the route parameter when it names a meal', () => expect(pickMeal('dinner', at(8))).toBe('dinner'));
  it('falls back to the clock for anything else', () => {
    expect(pickMeal(undefined, at(8))).toBe('breakfast');
    expect(pickMeal('brunch', at(12))).toBe('lunch');
    expect(pickMeal(['lunch'], at(18))).toBe('dinner');
  });
  it('knows the four meals', () => {
    expect(isMeal('snack')).toBe(true);
    expect(isMeal('Snack')).toBe(false);
  });
});

describe('eatenAtFor', () => {
  it('is now when the meal is logged in its own slot', () => expect(eatenAtFor('breakfast', at(8, 15))).toBe('2026-11-12T08:15:05'));
  it('is now for a snack', () => expect(eatenAtFor('snack', at(15, 40))).toBe('2026-11-12T15:40:05'));
  it('is the usual time when a meal is logged later in the day', () => {
    expect(eatenAtFor('breakfast', at(21))).toBe('2026-11-12T08:00:00');
    expect(eatenAtFor('lunch', at(19, 30))).toBe('2026-11-12T12:30:00');
  });
  it('is never later than now', () => expect(eatenAtFor('dinner', at(9))).toBe('2026-11-12T09:00:05'));
});
