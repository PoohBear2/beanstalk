import { describe, expect, it } from 'vitest';
import { classifySleep, sleepDurationMinutes, weeklySleep } from '../src/sleep';

describe('sleepDurationMinutes', () => {
  it('counts across midnight', () => {
    expect(sleepDurationMinutes('22:30', '06:45')).toBe(8 * 60 + 15);
    expect(sleepDurationMinutes('23:59', '00:01')).toBe(2);
  });

  it('counts a same-day sleep', () => {
    expect(sleepDurationMinutes('00:30', '08:00')).toBe(450);
    expect(sleepDurationMinutes('13:00', '14:30')).toBe(90);
  });

  it('is zero when bedtime equals wake time', () => {
    expect(sleepDurationMinutes('07:00', '07:00')).toBe(0);
  });

  it('accepts a single-digit hour and rejects nonsense', () => {
    expect(sleepDurationMinutes('9:00', '10:00')).toBe(60);
    expect(() => sleepDurationMinutes('24:00', '07:00')).toThrow(RangeError);
    expect(() => sleepDurationMinutes('22:60', '07:00')).toThrow(RangeError);
    expect(() => sleepDurationMinutes('ten', '07:00')).toThrow(RangeError);
  });
});

describe('classifySleep', () => {
  const teen = { minHours: 8, maxHours: 10 };
  it('is in range at both ends', () => {
    expect(classifySleep(8, teen)).toBe('in_range');
    expect(classifySleep(10, teen)).toBe('in_range');
    expect(classifySleep(9.2, teen)).toBe('in_range');
  });
  it('is short below and long above', () => {
    expect(classifySleep(7.98, teen)).toBe('short');
    expect(classifySleep(10.02, teen)).toBe('long');
  });
  it('is never long when the target has no upper bound', () => {
    expect(classifySleep(12, { minHours: 7, maxHours: null })).toBe('in_range');
    expect(classifySleep(6.5, { minHours: 7, maxHours: null })).toBe('short');
  });
});

describe('weeklySleep', () => {
  const night = (date: string, bedtime: string, wake: string) => ({ date, bedtime, wake });
  it('averages the nights of the seven days ending today', () => {
    const w = weeklySleep(
      [
        night('2025-03-01', '23:00', '07:00'), // 8 days back: outside
        night('2025-03-03', '23:00', '07:00'), // 8 h
        night('2025-03-09', '22:00', '07:00'), // 9 h
        night('2025-03-10', '22:00', '06:00'), // tomorrow: ignored
      ],
      '2025-03-09',
      15,
    );
    expect(w.nights).toBe(2);
    expect(w.averageHours).toBeCloseTo(8.5, 9);
    expect(w.classification).toBe('in_range');
  });

  it('includes the day six days back and not the seventh', () => {
    const entries = [night('2025-03-03', '23:00', '06:00'), night('2025-03-02', '20:00', '08:00')];
    expect(weeklySleep(entries, '2025-03-09', 15).nights).toBe(1);
  });

  it('keeps the last entry when a date is logged twice', () => {
    const w = weeklySleep([night('2025-03-09', '23:00', '05:00'), night('2025-03-09', '22:00', '07:00')], '2025-03-09', 15);
    expect(w.nights).toBe(1);
    expect(w.averageHours).toBeCloseTo(9, 9);
  });

  it('classifies a short week and reports nothing for an empty one', () => {
    expect(weeklySleep([night('2025-03-09', '00:30', '06:30')], '2025-03-09', 15).classification).toBe('short');
    expect(weeklySleep([], '2025-03-09', 15)).toEqual({ nights: 0, averageHours: null, classification: null });
  });

  it('crosses a year boundary', () => {
    const w = weeklySleep([night('2024-12-29', '22:00', '07:00'), night('2025-01-02', '22:00', '07:00')], '2025-01-03', 10);
    expect(w.nights).toBe(2);
    expect(w.classification).toBe('in_range');
  });
});
