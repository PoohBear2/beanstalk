import { describe, expect, it } from 'vitest';
import { averageSameDay, isDue, nextMeasureDate, timeOfDayBucket, timeOfDayNote } from '../src/measureDay';
import { ASSUMED, PUBLISHED } from '../src/assumptions';

describe('nextMeasureDate', () => {
  it('is the same day one calendar month later', () => {
    expect(nextMeasureDate('2025-03-15')).toBe('2025-04-15');
    expect(nextMeasureDate('2025-12-05')).toBe('2026-01-05');
  });
  it('clamps to the length of the next month', () => {
    expect(nextMeasureDate('2025-01-31')).toBe('2025-02-28');
    expect(nextMeasureDate('2024-01-31')).toBe('2024-02-29');
    expect(nextMeasureDate('2025-01-29')).toBe('2025-02-28');
    expect(nextMeasureDate('2025-03-31')).toBe('2025-04-30');
    expect(nextMeasureDate('2025-02-28')).toBe('2025-03-28');
  });
  it('throws on a string that is not a date', () => {
    expect(() => nextMeasureDate('2025-02-30')).toThrow(RangeError);
  });
});

describe('isDue', () => {
  it('is due when nothing was ever measured', () => {
    expect(isDue(null, '2025-03-15')).toBe(true);
  });
  it('is due on and after the next measure date, not before', () => {
    expect(isDue('2025-03-15', '2025-04-14')).toBe(false);
    expect(isDue('2025-03-15', '2025-04-15')).toBe(true);
    expect(isDue('2025-03-15', '2025-06-01')).toBe(true);
    expect(isDue('2025-01-31', '2025-02-28')).toBe(true);
    expect(isDue('2025-01-31', '2025-02-27')).toBe(false);
  });
});

describe('averageSameDay', () => {
  it('takes the mean of entries within a day, days in date order', () => {
    const days = averageSameDay([
      { date: '2025-03-02', heightCm: 160.0 },
      { date: '2025-03-01', heightCm: 159.4 },
      { date: '2025-03-01', heightCm: 159.6 },
      { date: '2025-03-01', heightCm: 159.8 },
    ]);
    expect(days.map((d) => d.date)).toEqual(['2025-03-01', '2025-03-02']);
    expect(days[0]!.heightCm).toBeCloseTo(159.6, 9);
    expect(days[0]!.count).toBe(3);
    expect(days[0]!.inconsistent).toBe(false);
    expect(days[1]).toEqual({ date: '2025-03-02', heightCm: 160, count: 1, spreadCm: 0, inconsistent: false });
  });

  it('flags a day whose entries differ by more than the tolerance', () => {
    const t = ASSUMED.sameDayToleranceCm;
    const [within] = averageSameDay([{ date: '2025-03-01', heightCm: 160 }, { date: '2025-03-01', heightCm: 160 + t }]);
    const [beyond] = averageSameDay([{ date: '2025-03-01', heightCm: 160 }, { date: '2025-03-01', heightCm: 160 + t + 0.1 }]);
    expect(within!.inconsistent).toBe(false);
    expect(beyond!.inconsistent).toBe(true);
    expect(beyond!.spreadCm).toBeCloseTo(t + 0.1, 9);
  });

  it('takes a tolerance of its own', () => {
    const [d] = averageSameDay([{ date: '2025-03-01', heightCm: 160 }, { date: '2025-03-01', heightCm: 160.3 }], 0.2);
    expect(d!.inconsistent).toBe(true);
  });

  it('returns nothing for no entries and skips entries that are not usable', () => {
    expect(averageSameDay([])).toEqual([]);
    expect(averageSameDay([{ date: 'nope', heightCm: 160 }, { date: '2025-03-01', heightCm: Number.NaN }])).toEqual([]);
  });
});

describe('time of day', () => {
  it('buckets by the cut-off hour', () => {
    expect(timeOfDayBucket('07:15')).toBe('morning');
    expect(timeOfDayBucket('11:59')).toBe('morning');
    expect(timeOfDayBucket('12:00')).toBe('evening');
    expect(timeOfDayBucket('21:30')).toBe('evening');
  });

  it('notes a change of bucket, in the direction it went', () => {
    expect(timeOfDayNote('07:30', '20:00')).toBe('evening_after_morning');
    expect(timeOfDayNote('20:00', '07:30')).toBe('morning_after_evening');
  });

  it('says nothing for the same bucket or a first measurement', () => {
    expect(timeOfDayNote('07:30', '09:00')).toBeNull();
    expect(timeOfDayNote('19:00', '22:00')).toBeNull();
    expect(timeOfDayNote(null, '22:00')).toBeNull();
  });

  it('carries the published size of the morning-evening difference', () => {
    expect(PUBLISHED.diurnalLossMm).toEqual({ low: 14, high: 18 });
  });
});
