import { describe, expect, it } from 'vitest';
import { addDays, ageYearsOn, niceDay } from './dates';

describe('dates', () => {
  it('writes days the way people say them', () => {
    expect(niceDay('2026-12-12', '2026-11-12')).toBe('Dec 12');
    expect(niceDay('2027-01-03', '2026-11-12')).toBe('Jan 3, 2027');
    expect(niceDay('2026-11-12T08:00:00', '2026-11-12')).toBe('Nov 12');
  });
  it('adds days across months and ages by date', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(ageYearsOn('2012-11-12', '2026-11-12')).toBeCloseTo(14, 1);
  });
});
