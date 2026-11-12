import { describe, expect, it } from 'vitest';
import { ADEQUACY_DISCLAIMER_KEY, MIN_LOGGED_DAYS, WINDOW_DAYS, weeklyAdequacy } from '../src/adequacy';
import { dailyTargets } from '../src/dri';
import type { LoggedDay, Per100g } from '../src/types';

const targets = dailyTargets('female', 15)!; // protein 46, calcium 1300, vit D 15, iron 15, zinc 9

/** One item of 100 g, so the per-100 g values are the day's intake. */
function day(date: string, per100g: Per100g, usualDay = true): LoggedDay {
  return { date, items: [{ grams: 100, per100g }], usualDay };
}
const full: Per100g = { protein_g: 60, calcium_mg: 1300, vitd_ug: 15, iron_mg: 15, zinc_mg: 9 };
function run(n: number, start = 1, per100g: Per100g = full): LoggedDay[] {
  return Array.from({ length: n }, (_, i) => day(`2026-03-${String(start + i).padStart(2, '0')}`, per100g));
}

describe('weeklyAdequacy', () => {
  it('uses the constants in assumptions', () => {
    expect(MIN_LOGGED_DAYS).toBe(7);
    expect(WINDOW_DAYS).toBe(14);
  });

  it('rates nothing with fewer than 7 logged days', () => {
    const r = weeklyAdequacy(run(6), targets, '2026-03-06');
    expect(r.daysUsed).toBe(6);
    expect(r.daysNeeded).toBe(7);
    for (const n of Object.values(r.nutrients)) {
      expect(n.rating).toBe('not_enough_data');
      expect(n.meanIntake).toBeNull();
      expect(n.shareOfTarget).toBeNull();
    }
  });

  it('rates nothing with no days at all', () => {
    const r = weeklyAdequacy([], targets, '2026-03-06');
    expect(r.daysUsed).toBe(0);
    expect(r.nutrients.calcium_mg.rating).toBe('not_enough_data');
  });

  it('rates every nutrient on_track when the 7-day mean meets the target', () => {
    const r = weeklyAdequacy(run(7), targets, '2026-03-07');
    expect(r.daysUsed).toBe(7);
    expect(r.nutrients.calcium_mg).toEqual({ meanIntake: 1300, target: 1300, shareOfTarget: 1, rating: 'on_track' });
    expect(r.nutrients.protein_g.rating).toBe('on_track');
    expect(r.nutrients.vitd_ug.rating).toBe('on_track');
  });

  it('is a mean over days, not a verdict on any one of them', () => {
    // Calcium: six days at 1300 and one at 0 -> mean 1114 = 0.857 of target -> on track.
    const days = [...run(6), day('2026-03-07', { ...full, calcium_mg: 0 })];
    const r = weeklyAdequacy(days, targets, '2026-03-07');
    expect(r.nutrients.calcium_mg.meanIntake).toBeCloseTo((1300 * 6) / 7, 6);
    expect(r.nutrients.calcium_mg.rating).toBe('on_track');
    expect(JSON.stringify(r)).not.toMatch(/"date"/);
  });

  it('puts the line at 0.8 of the target', () => {
    const at = weeklyAdequacy(run(7, 1, { ...full, iron_mg: 12 }), targets, '2026-03-07');
    expect(at.nutrients.iron_mg.shareOfTarget).toBeCloseTo(0.8, 9);
    expect(at.nutrients.iron_mg.rating).toBe('on_track');
    const under = weeklyAdequacy(run(7, 1, { ...full, iron_mg: 11.9 }), targets, '2026-03-07');
    expect(under.nutrients.iron_mg.rating).toBe('could_use_more');
    expect(under.nutrients.zinc_mg.rating).toBe('on_track');
  });

  it('adds up the items of a day, scaled by grams', () => {
    const days = run(7).map((d) => ({
      ...d,
      items: [
        { grams: 244, per100g: { calcium_mg: 120 } },
        { grams: 50, per100g: { calcium_mg: 700, protein_g: 25 } },
      ],
    }));
    const r = weeklyAdequacy(days, targets, '2026-03-07');
    expect(r.nutrients.calcium_mg.meanIntake).toBeCloseTo(292.8 + 350, 6);
    expect(r.nutrients.protein_g.meanIntake).toBeCloseTo(12.5, 6);
    expect(r.nutrients.iron_mg.meanIntake).toBe(0);
  });

  it('uses only the 7 most recent logged days', () => {
    const old = run(3, 1, { ...full, calcium_mg: 0 }); // Mar 1-3
    const recent = run(7, 4); // Mar 4-10
    const r = weeklyAdequacy([...old, ...recent], targets, '2026-03-10');
    expect(r.daysUsed).toBe(7);
    expect(r.nutrients.calcium_mg.meanIntake).toBe(1300);
  });

  it('ignores days outside the 14-day window and days after asOf', () => {
    const days = [...run(4, 1), ...run(4, 20)]; // Mar 1-4 and Mar 20-23
    const r = weeklyAdequacy(days, targets, '2026-03-23'); // window is Mar 10-23
    expect(r.daysUsed).toBe(4);
    expect(r.nutrients.calcium_mg.rating).toBe('not_enough_data');
    expect(r.windowStart).toBe('2026-03-10');
    expect(r.windowEnd).toBe('2026-03-23');
    const future = weeklyAdequacy(run(7, 10), targets, '2026-03-12');
    expect(future.daysUsed).toBe(3);
  });

  it('allows gaps: 7 logged days anywhere in the 14', () => {
    const days = [1, 3, 5, 7, 9, 11, 13].map((d) => day(`2026-03-${String(d).padStart(2, '0')}`, full));
    expect(weeklyAdequacy(days, targets, '2026-03-14').nutrients.zinc_mg.rating).toBe('on_track');
  });

  it('leaves out days marked not usual and empty days', () => {
    const days = [...run(6), day('2026-03-07', { calcium_mg: 0 }, false), { date: '2026-03-08', items: [], usualDay: true }];
    const r = weeklyAdequacy(days, targets, '2026-03-08');
    expect(r.daysUsed).toBe(6);
    expect(r.nutrients.calcium_mg.rating).toBe('not_enough_data');
  });

  it('merges two entries for the same date into one day', () => {
    const days = [...run(7), day('2026-03-07', { calcium_mg: 700 })];
    const r = weeklyAdequacy(days, targets, '2026-03-07');
    expect(r.daysUsed).toBe(7);
    expect(r.nutrients.calcium_mg.meanIntake).toBeCloseTo(1300 + 100, 6);
  });

  it('crosses month and year ends', () => {
    const days = ['2025-12-28', '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03'].map((d) => day(d, full));
    const r = weeklyAdequacy(days, targets, '2026-01-03');
    expect(r.daysUsed).toBe(7);
    expect(r.windowStart).toBe('2025-12-21');
  });

  it('skips days with a malformed date and throws on a malformed asOf', () => {
    const r = weeklyAdequacy([...run(7), day('yesterday', full)], targets, '2026-03-07');
    expect(r.daysUsed).toBe(7);
    expect(() => weeklyAdequacy(run(7), targets, 'today')).toThrow(RangeError);
  });

  it('carries the disclaimer key and a note that food is not the only source of vitamin D', () => {
    const r = weeklyAdequacy(run(7), targets, '2026-03-07');
    expect(r.disclaimerKey).toBe(ADEQUACY_DISCLAIMER_KEY);
    expect(ADEQUACY_DISCLAIMER_KEY).toBe('nutrition.weekly_guide_not_measurement');
    expect(r.notes).toContain('vitamin_d_also_from_sun');
  });

  it('never mentions energy', () => {
    expect(JSON.stringify(weeklyAdequacy(run(7), targets, '2026-03-07'))).not.toMatch(/kcal|calorie|energy/i);
  });
});
