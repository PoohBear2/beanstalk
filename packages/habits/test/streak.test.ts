import { describe, expect, it } from 'vitest';
import { computeStreak } from '../src/streak';
import { isoWeekIndex, dayNumber } from '../src/dates';

// 2025-01-06 is a Monday.
const MON = '2025-01-06', TUE = '2025-01-07', WED = '2025-01-08', THU = '2025-01-09', FRI = '2025-01-10';
const SAT = '2025-01-11', SUN = '2025-01-12', MON2 = '2025-01-13', TUE2 = '2025-01-14', WED2 = '2025-01-15';

describe('ISO weeks', () => {
  it('start on Monday', () => {
    const w = (d: string) => isoWeekIndex(dayNumber(d)!);
    expect(new Date(`${MON}T00:00:00Z`).getUTCDay()).toBe(1);
    expect(w(MON)).toBe(w(SUN));
    expect(w(MON2)).toBe(w(MON) + 1);
    expect(w('2025-01-05')).toBe(w(MON) - 1);
    expect(w('2024-12-30')).toBe(w('2025-01-05')); // one ISO week across the new year
  });
});

describe('computeStreak', () => {
  it('is all zero with nothing completed', () => {
    expect(computeStreak([], WED)).toEqual({ current: 0, longest: 0, freezeUsedThisWeek: false, atRisk: false, frozenDays: [] });
  });

  it('counts consecutive days up to and including today', () => {
    expect(computeStreak([MON, TUE, WED], WED)).toMatchObject({ current: 3, longest: 3, freezeUsedThisWeek: false, atRisk: false });
  });

  it('keeps the streak and marks it at risk while today is not done', () => {
    expect(computeStreak([MON, TUE], WED)).toMatchObject({ current: 2, longest: 2, atRisk: true, freezeUsedThisWeek: false });
  });

  it('covers one missed day in a week with the freeze; the frozen day adds nothing to the count', () => {
    const s = computeStreak([MON, TUE, THU, FRI], FRI);
    expect(s).toEqual({ current: 4, longest: 4, freezeUsedThisWeek: true, atRisk: false, frozenDays: [WED] });
  });

  it('breaks on a second missed day in the same week', () => {
    const s = computeStreak([MON, WED, FRI], FRI);
    expect(s).toMatchObject({ current: 1, longest: 2, freezeUsedThisWeek: true, atRisk: false });
    expect(s.frozenDays).toEqual([TUE]);
  });

  it('breaks on two missed days in a row', () => {
    expect(computeStreak([MON, THU], THU)).toMatchObject({ current: 1, longest: 1 });
  });

  it('holds through yesterday missed when the freeze was free, and is at risk', () => {
    expect(computeStreak([MON, TUE], THU)).toMatchObject({ current: 2, atRisk: true, freezeUsedThisWeek: true });
  });

  it('is gone when yesterday and the day before were both missed', () => {
    expect(computeStreak([MON, TUE], FRI)).toMatchObject({ current: 0, longest: 2, atRisk: false });
  });

  it('gives each week its own freeze', () => {
    // Sat done, Sun missed (week 1), Mon done, Tue missed (week 2), Wed done.
    const s = computeStreak([FRI, SAT, MON2, WED2], WED2);
    expect(s).toMatchObject({ current: 4, longest: 4, freezeUsedThisWeek: true });
    expect(s.frozenDays).toEqual([SUN, TUE2]);
  });

  it('does not stack two weeks\' freezes over Sunday and Monday', () => {
    const s = computeStreak([FRI, SAT, TUE2, WED2], WED2);
    expect(s).toMatchObject({ current: 2, longest: 2 });
  });

  it('does not carry an unused freeze into the next week', () => {
    // Week 1 complete with no miss; week 2 misses Tue and Thu.
    const week1 = [MON, TUE, WED, THU, FRI, SAT, SUN];
    const s = computeStreak([...week1, MON2, WED2, '2025-01-17'], '2025-01-17');
    expect(s).toMatchObject({ current: 1, longest: 9 });
  });

  it('reports the freeze as unused when it was last week\'s', () => {
    const s = computeStreak([MON, TUE, THU, FRI, SAT, SUN, MON2], MON2);
    expect(s).toMatchObject({ current: 7, freezeUsedThisWeek: false });
    expect(s.frozenDays).toEqual([WED]);
  });

  it('does not spend a freeze when there is no streak to protect', () => {
    // Mon done, Tue+Wed missed (broken), Thu missed with streak 0, Fri done, Sat missed, Sun done.
    // Tue took the week's freeze, so Sat breaks.
    expect(computeStreak([MON, FRI, SUN], SUN)).toMatchObject({ current: 1, longest: 1 });
    // Next week: nothing done Mon, done Tue, missed Wed, done Thu -> Wed is covered.
    expect(computeStreak([TUE2, '2025-01-16'], '2025-01-16')).toMatchObject({ current: 2, freezeUsedThisWeek: true });
  });

  it('keeps the longest streak after a break', () => {
    const s = computeStreak([MON, TUE, WED, THU, MON2], MON2);
    expect(s).toMatchObject({ current: 1, longest: 4 });
  });

  it('runs across a year boundary', () => {
    const s = computeStreak(['2024-12-29', '2024-12-30', '2024-12-31', '2025-01-01', '2025-01-02'], '2025-01-02');
    expect(s).toMatchObject({ current: 5, longest: 5, freezeUsedThisWeek: false });
  });

  it('treats Dec 30 - Jan 5 as one week with one freeze', () => {
    // Mon Dec 30 done, Tue Dec 31 missed, Wed Jan 1 done, Thu Jan 2 missed, Fri Jan 3 done.
    const s = computeStreak(['2024-12-30', '2025-01-01', '2025-01-03'], '2025-01-03');
    expect(s).toMatchObject({ current: 1, longest: 2, freezeUsedThisWeek: true });
    expect(s.frozenDays).toEqual(['2024-12-31']);
  });

  it('runs across a leap day', () => {
    expect(computeStreak(['2024-02-28', '2024-02-29', '2024-03-01'], '2024-03-01')).toMatchObject({ current: 3 });
    // 2025 has no Feb 29: the string is not a date and is ignored; Feb 28 -> Mar 1 are consecutive.
    expect(computeStreak(['2025-02-28', '2025-02-29', '2025-03-01'], '2025-03-01')).toMatchObject({ current: 2 });
  });

  it('ignores duplicates', () => {
    expect(computeStreak([MON, MON, TUE, TUE, TUE], TUE)).toMatchObject({ current: 2, longest: 2 });
  });

  it('gives the same answer for any input order', () => {
    const days = [MON, TUE, THU, FRI, SAT, SUN, MON2, TUE2];
    const a = computeStreak(days, TUE2);
    expect(computeStreak([...days].reverse(), TUE2)).toEqual(a);
    expect(computeStreak([THU, TUE2, MON, SAT, SUN, MON2, FRI, TUE], TUE2)).toEqual(a);
    expect(a).toMatchObject({ current: 8, longest: 8 });
  });

  it('ignores future dates', () => {
    expect(computeStreak([MON, TUE, WED, THU, FRI], TUE)).toMatchObject({ current: 2, longest: 2, atRisk: false });
    expect(computeStreak([THU, FRI], TUE)).toMatchObject({ current: 0, longest: 0, atRisk: false });
  });

  it('ignores strings that are not dates', () => {
    expect(computeStreak(['', 'yesterday', '2025-13-01', '2025-1-7', MON, TUE], TUE)).toMatchObject({ current: 2 });
  });

  it('throws when today is not a date', () => {
    expect(() => computeStreak([MON], 'today')).toThrow(RangeError);
  });

  it('does not change its input and returns the same result twice', () => {
    const days = [TUE, MON];
    const a = computeStreak(days, WED);
    expect(days).toEqual([TUE, MON]);
    expect(computeStreak(days, WED)).toEqual(a);
  });

  it('handles a long history', () => {
    const days: string[] = [];
    const start = dayNumber('2022-01-03')!; // a Monday
    for (let i = 0; i < 1000; i++) if (i % 7 !== 2) days.push(new Date((start + i) * 86400000).toISOString().slice(0, 10));
    const last = days[days.length - 1]!;
    // One miss per week, every week: never breaks.
    expect(computeStreak(days, last)).toMatchObject({ current: days.length, longest: days.length });
  });
});
