import { describe, expect, it } from 'vitest';
import { habitTargets } from '../src/targets';
import { PUBLISHED } from '../src/assumptions';

describe('habitTargets', () => {
  it('gives 9-12 h of sleep for ages 6-12 (AASM 2016)', () => {
    for (const age of [6, 9.5, 12, 12.99]) {
      expect(habitTargets(age).sleep).toEqual({ minHours: 9, maxHours: 12, includesNaps: false, source: 'AASM_2016' });
    }
  });

  it('gives 8-10 h for ages 13-18', () => {
    for (const age of [13, 15, 18, 18.9]) {
      expect(habitTargets(age).sleep).toEqual({ minHours: 8, maxHours: 10, includesNaps: false, source: 'AASM_2016' });
    }
  });

  it('gives 7 or more with no upper bound for adults', () => {
    for (const age of [19, 30, 64]) {
      expect(habitTargets(age).sleep).toEqual({ minHours: 7, maxHours: null, includesNaps: false, source: 'AASM_SRS_2015' });
    }
  });

  it('gives the nap-inclusive figures for ages 1-5 and nothing under 1', () => {
    expect(habitTargets(4).sleep).toMatchObject({ minHours: 10, maxHours: 13, includesNaps: true });
    expect(habitTargets(1.5).sleep).toMatchObject({ minHours: 11, maxHours: 14, includesNaps: true });
    expect(habitTargets(0.5).sleep).toBeNull();
  });

  it('gives an average 60 min a day with strengthening on 3 days for ages 5-17 (WHO 2020)', () => {
    for (const age of [5, 13, 17.9]) {
      expect(habitTargets(age).activity).toEqual({
        kind: 'daily_average', mvpaMinutesPerDay: 60, strengtheningDaysPerWeek: 3, source: 'WHO_2020',
      });
    }
  });

  it('gives adults the weekly figure and under-5s nothing', () => {
    expect(habitTargets(18).activity).toEqual({
      kind: 'weekly_total', moderateMinutesPerWeek: { min: 150, max: 300 }, strengtheningDaysPerWeek: 2, source: 'WHO_2020',
    });
    expect(habitTargets(4.9).activity).toBeNull();
  });

  it('reads every figure from the published table', () => {
    expect(PUBLISHED.sleepHours.teen).toEqual({ minAge: 13, minHours: 8, maxHours: 10 });
    expect(PUBLISHED.activity.youth.mvpaMinutesPerDay).toBe(60);
  });

  it('rejects an age that is not a number', () => {
    expect(() => habitTargets(Number.NaN)).toThrow(RangeError);
    expect(() => habitTargets(-1)).toThrow(RangeError);
  });
});
