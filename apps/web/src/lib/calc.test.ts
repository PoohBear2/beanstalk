import { describe, expect, it } from 'vitest';
import { heightAtZ, midParentalTarget, remainingAfterMenarche } from '@beanstalk/engine';
import { Z90, afterFirstPeriod, familyRange, farBelowFamily, percentileNow, projectionRange } from './calc';

describe('percentileNow', () => {
  it('puts the CDC median at the 50th', () => {
    const r = percentileNow('male', 10, heightAtZ('male', 10, 0));
    expect(r.percentile).toBeCloseTo(50, 3);
    expect(r.belowMinus2Sd).toBe(false);
  });
  it('flags only below -2 SD', () => {
    expect(percentileNow('female', 9, heightAtZ('female', 9, -2.1)).belowMinus2Sd).toBe(true);
    expect(percentileNow('female', 9, heightAtZ('female', 9, -1.9)).belowMinus2Sd).toBe(false);
  });
});

describe('projectionRange', () => {
  it('keeps the percentile to age 20, 90% range from a 5 cm standard error', () => {
    const r = projectionRange('male', 7, heightAtZ('male', 7, 0.5));
    expect(r.adult).toBe(false);
    expect(r.widened).toBe(false);
    expect(r.pointCm).toBeCloseTo(heightAtZ('male', 20, 0.5), 6);
    expect(r.highCm - r.pointCm).toBeCloseTo(Z90 * 5, 6);
    expect(r.pointCm - r.lowCm).toBeCloseTo(Z90 * 5, 6);
  });
  it('is wider in the likely puberty years', () => {
    const r = projectionRange('female', 12, heightAtZ('female', 12, 0));
    expect(r.widened).toBe(true);
    expect(r.highCm - r.pointCm).toBeCloseTo(Z90 * 5 * 1.25, 6);
  });
  it('never goes below today', () => {
    const h = heightAtZ('female', 16, 0);
    const r = projectionRange('female', 16, h);
    expect(r.lowCm).toBeGreaterThanOrEqual(h);
    expect(r.pointCm).toBeGreaterThanOrEqual(r.lowCm);
    expect(r.highCm).toBeGreaterThanOrEqual(r.pointCm);
  });
  it('gives no projection from 18', () => {
    expect(projectionRange('male', 18, 176)).toEqual({ adult: true, pointCm: 176, lowCm: 176, highCm: 176, widened: false });
  });
});

describe('family range', () => {
  it('is Tanner: (mother + father +/- 13) / 2, +/- 8.5', () => {
    expect(familyRange('male', 165, 180)).toEqual({ targetCm: 179, lowCm: 170.5, highCm: 187.5 });
    expect(familyRange('female', 165, 180)).toEqual({ targetCm: 166, lowCm: 157.5, highCm: 174.5 });
    expect(familyRange('male', 160, 175)).toEqual(midParentalTarget('male', 160, 175));
  });
  it('flags more than 10 cm under the target', () => {
    expect(farBelowFamily(168.9, 179)).toBe(true);
    expect(farBelowFamily(169, 179)).toBe(false);
    expect(farBelowFamily(185, 179)).toBe(false);
  });
});

describe('afterFirstPeriod', () => {
  it('adds the engine figures to the height', () => {
    const left = remainingAfterMenarche(12, 12);
    const r = afterFirstPeriod(12, 12, 150);
    expect(left.meanCm).toBeCloseTo(6.6, 6);
    expect(r.meanCm).toBeCloseTo(6.6, 6);
    expect(r.adultMeanCm).toBeCloseTo(156.6, 6);
    expect(r.adultHighCm).toBeCloseTo(150 + left.highCm, 6);
    expect(r.done).toBe(false);
  });
  it('uses the early and late groups', () => {
    expect(afterFirstPeriod(10.5, 10.5, 140).meanCm).toBeCloseTo(8.2, 6);
    expect(afterFirstPeriod(13.5, 13.5, 155).meanCm).toBeCloseTo(4.4, 6);
  });
  it('is done four years on', () => {
    const r = afterFirstPeriod(12, 16, 160);
    expect(r.done).toBe(true);
    expect(r.meanCm).toBe(0);
    expect(r.adultHighCm).toBe(160);
  });
});
