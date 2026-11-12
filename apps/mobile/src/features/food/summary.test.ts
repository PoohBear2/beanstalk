import { describe, expect, it } from 'vitest';
import { NUTRIENT_IDEAS } from './ideas';
import { groupLines, weekSummary, weekWindowStart } from './summary';

const teen = { sex: 'female' as const, dob: '2011-06-01' };
const today = '2026-11-12';
const row = (day: string, nutrients: Record<string, number>, groups: Record<string, number> = {}, grams = 200) => ({ day, grams, nutrients, groups });
const full = { protein_g: 60, calcium_mg: 1300, vitd_ug: 15, iron_mg: 15, zinc_mg: 11 };

describe('groupLines', () => {
  it('adds up today by food group against the age targets', () => {
    const lines = groupLines([row(today, {}, { dairy: 1 }), row(today, {}, { dairy: 0.5 }), row(today, {}, { fruit: 1 }), row(today, {}, {})], teen, today);
    expect(lines.map((l) => l.group)).toEqual(['fruit', 'vegetables', 'grains', 'protein', 'dairy']);
    const dairy = lines.find((l) => l.group === 'dairy')!;
    expect(dairy.amount).toBeCloseTo(1.5, 6);
    expect(dairy.target).toBe(3);
    expect(dairy.fraction).toBeCloseTo(0.5, 6);
    expect(lines.find((l) => l.group === 'vegetables')!.amount).toBe(0);
  });
  it('shows amounts with no target outside the ages covered', () => {
    const lines = groupLines([row(today, {}, { fruit: 2 })], { sex: 'male', dob: '1960-01-01' }, today);
    expect(lines.find((l) => l.group === 'fruit')).toEqual({ group: 'fruit', amount: 2, target: null, fraction: 0 });
  });
});

describe('weekSummary', () => {
  const days = (n: number) => Array.from({ length: n }, (_, i) => `2026-11-${String(12 - i).padStart(2, '0')}`);
  it('counts days until there are seven', () => {
    const s = weekSummary(days(3).map((d) => row(d, full)), [], teen, today)!;
    expect(s).toEqual({ daysUsed: 3, daysNeeded: 7, lines: [] });
  });
  it('gives a line and one idea for each of the five nutrients after seven days', () => {
    const s = weekSummary(days(7).map((d) => row(d, { ...full, calcium_mg: 300 })), [], teen, today)!;
    expect(s.daysUsed).toBe(7);
    expect(s.lines.map((l) => [l.key, l.rating])).toEqual([['protein_g', 'on_track'], ['calcium_mg', 'could_use_more'], ['vitd_ug', 'on_track'], ['iron_mg', 'on_track'], ['zinc_mg', 'on_track']]);
    for (const l of s.lines) expect(NUTRIENT_IDEAS[l.key].map((i) => i.label)).toContain(l.idea);
  });
  it('leaves out days the evening check marked as not usual', () => {
    const s = weekSummary(days(7).map((d) => row(d, full)), [{ day: '2026-11-10', usualDay: false }], teen, today)!;
    expect(s.daysUsed).toBe(6);
    expect(s.lines).toEqual([]);
  });
  it('uses body weight for the protein target when there is one', () => {
    const rows = days(7).map((d) => row(d, { ...full, protein_g: 40 }));
    expect(weekSummary(rows, [], teen, today)!.lines[0]!.rating).toBe('on_track');
    expect(weekSummary(rows, [], { ...teen, weightKg: 80 }, today)!.lines[0]!.rating).toBe('could_use_more');
  });
  it('is null when the age has no targets', () => expect(weekSummary([], [], { sex: 'male', dob: '1960-01-01' }, today)).toBeNull());
  it('reads a 14-day window', () => expect(weekWindowStart(today)).toBe('2026-10-30'));
});
