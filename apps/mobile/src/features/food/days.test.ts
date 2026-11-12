import { describe, expect, it } from 'vitest';
import { dailyTargets, foodGroupProgress, foodGroupTargets, weeklyAdequacy } from '@beanstalk/nutrition';
import { buildDays, clockLabel, groupByMeal, minuteOf, occasionMinutes, reviewTimes, toLoggedItem } from './days';
import { buildEntry } from './logEntry';

const row = (day: string, nutrients: Record<string, number>, grams = 200, groups: Record<string, number> = {}) => ({ day, grams, nutrients, groups });
const full = { protein_g: 60, calcium_mg: 1300, vitd_ug: 15, iron_mg: 15, zinc_mg: 11 };

describe('toLoggedItem', () => {
  it('gives back the amounts that were saved', () => {
    const e = buildEntry({ food: { description: 'Milk', per100g: { protein_g: 3.3, calcium_mg: 125 }, foodGroup: 'dairy', groupEqPer100g: 100 / 244 }, portion: { description: '1 cup', grams: 244 }, quantity: 2, amount: '2', meal: 'lunch', source: 'fndds', ref: null, now: new Date(2026, 10, 12, 12) });
    const item = toLoggedItem(e);
    expect(item.grams).toBe(488);
    expect(item.per100g.protein_g).toBeCloseTo(3.3, 2);
    expect(item.per100g.zinc_mg).toBeUndefined();
    expect(item.foodGroup?.group).toBe('dairy');
    const progress = foodGroupProgress([item], foodGroupTargets('female', 15)!);
    expect(progress.dairy.amount).toBeCloseTo(2, 2);
    expect(progress.fruit.amount).toBe(0);
  });
  it('survives a row with no weight or odd values', () => {
    expect(toLoggedItem(row('2026-11-12', { protein_g: 5 }, 0))).toEqual({ grams: 0, per100g: {}, foodGroup: null });
    expect(toLoggedItem(row('2026-11-12', { protein_g: Number.NaN, calcium_mg: -1 }, 100, { cake: 1 })).per100g).toEqual({});
  });
});

describe('buildDays', () => {
  const days = Array.from({ length: 7 }, (_, i) => `2026-11-${String(6 + i).padStart(2, '0')}`);
  it('groups rows by day, in date order, usual unless the evening check said otherwise', () => {
    const built = buildDays([row('2026-11-07', full), row('2026-11-06', full), row('2026-11-07', full)], [{ day: '2026-11-07', usualDay: false }]);
    expect(built.map((d) => [d.date, d.items.length, d.usualDay])).toEqual([['2026-11-06', 1, true], ['2026-11-07', 2, false]]);
  });
  it('feeds the weekly guide: 7 usual days rate, fewer do not', () => {
    const targets = dailyTargets('female', 15)!;
    const seven = weeklyAdequacy(buildDays(days.map((d) => row(d, full)), []), targets, '2026-11-12');
    expect(seven.daysUsed).toBe(7);
    expect(seven.nutrients.calcium_mg.rating).toBe('on_track');
    const low = weeklyAdequacy(buildDays(days.map((d) => row(d, { ...full, iron_mg: 3 })), []), targets, '2026-11-12');
    expect(low.nutrients.iron_mg.rating).toBe('could_use_more');
    const withUnusual = weeklyAdequacy(buildDays(days.map((d) => row(d, full)), [{ day: '2026-11-09', usualDay: false }]), targets, '2026-11-12');
    expect(withUnusual.daysUsed).toBe(6);
    expect(withUnusual.nutrients.protein_g.rating).toBe('not_enough_data');
  });
});

describe('meals and times', () => {
  it('groups by meal', () => {
    const g = groupByMeal([{ meal: 'lunch' as const, id: 1 }, { meal: 'snack' as const, id: 2 }, { meal: 'lunch' as const, id: 3 }]);
    expect(g.lunch.map((r) => r.id)).toEqual([1, 3]);
    expect(g.breakfast).toEqual([]);
  });
  it('reads minutes', () => {
    expect(minuteOf('2026-11-12T08:05:00')).toBe(485);
    expect(minuteOf('07:30')).toBe(450);
    expect(minuteOf('nope')).toBeNull();
    expect(occasionMinutes([{ eatenAt: '2026-11-12T12:30:00' }, { eatenAt: '2026-11-12T08:00:00' }, { eatenAt: '2026-11-12T12:30:40' }, { eatenAt: 'x' }])).toEqual([480, 750]);
  });
  it('builds the evening check times', () => {
    const now = new Date(2026, 10, 12, 20, 30);
    expect(reviewTimes([{ eatenAt: '2026-11-12T12:30:00' }], '06:45', now)).toEqual({ wakeMinute: 405, reviewMinute: 1230, occasionMinutes: [750] });
    expect(reviewTimes([], null, now).wakeMinute).toBe(420);
    expect(reviewTimes([], '23:00', now).wakeMinute).toBe(420);
    expect(reviewTimes([], null, new Date(2026, 10, 12, 5, 0)).wakeMinute).toBe(299);
  });
  it('labels clock times', () => {
    expect(clockLabel(870)).toBe('2:30 pm');
    expect(clockLabel(0)).toBe('12:00 am');
    expect(clockLabel(720)).toBe('12:00 pm');
    expect(clockLabel(425)).toBe('7:05 am');
  });
});
