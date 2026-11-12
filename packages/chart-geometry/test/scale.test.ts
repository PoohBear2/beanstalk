import { describe, expect, it } from 'vitest';
import { linearScale, niceDomain, niceStep, niceTicks, round2 } from '../src/scale';

describe('linearScale', () => {
  it('maps the domain onto the range and back', () => {
    const s = linearScale([2, 20], [40, 400]);
    expect(s.map(2)).toBe(40);
    expect(s.map(20)).toBe(400);
    expect(s.map(11)).toBe(220);
    expect(s.invert(220)).toBe(11);
  });
  it('maps onto a flipped range, as a y axis needs', () => {
    const s = linearScale([100, 200], [300, 0]);
    expect(s.map(100)).toBe(300);
    expect(s.map(200)).toBe(0);
    expect(s.map(150)).toBe(150);
  });
  it('extrapolates outside the domain', () => {
    expect(linearScale([0, 10], [0, 100]).map(12)).toBe(120);
  });
  it('throws on an empty domain', () => {
    expect(() => linearScale([5, 5], [0, 100])).toThrow(RangeError);
  });
});

describe('niceStep', () => {
  it('is 1, 2 or 5 times a power of ten', () => {
    expect(niceStep(100, 5)).toBe(20);
    expect(niceStep(18, 9)).toBe(2);
    expect(niceStep(60, 6)).toBe(10);
    expect(niceStep(7, 6)).toBe(1);
    expect(niceStep(0.8, 4)).toBeCloseTo(0.2, 12);
    expect(niceStep(35, 6)).toBe(5);
  });
});

describe('niceTicks', () => {
  it('gives round values inside the domain, ends included when they are round', () => {
    expect(niceTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(2, 20, 9)).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
    expect(niceTicks(83.2, 191.4, 6)).toEqual([100, 120, 140, 160, 180]);
  });
  it('has no float dust', () => {
    expect(niceTicks(0.1, 0.9, 4)).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect(niceTicks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
  it('works below zero and for a reversed pair', () => {
    expect(niceTicks(-10, 10, 4)).toEqual([-10, -5, 0, 5, 10]);
    expect(niceTicks(100, 0, 5)).toEqual([0, 20, 40, 60, 80, 100]);
  });
  it('honours a smallest step', () => {
    expect(niceTicks(10, 12, 8, 1)).toEqual([10, 11, 12]);
  });
  it('gives the single value for an empty span', () => {
    expect(niceTicks(5, 5, 5)).toEqual([5]);
  });
  it('are evenly spaced and increasing for many spans', () => {
    for (const [a, b] of [[0, 1], [3, 97], [120.5, 190.2], [2, 20], [0, 1e6], [0.001, 0.002]] as const) {
      const t = niceTicks(a, b, 6);
      expect(t.length).toBeGreaterThanOrEqual(2);
      expect(t.length).toBeLessThanOrEqual(13);
      expect(t[0]!).toBeGreaterThanOrEqual(a);
      expect(t[t.length - 1]!).toBeLessThanOrEqual(b);
      const step = t[1]! - t[0]!;
      for (let i = 1; i < t.length; i++) expect(t[i]! - t[i - 1]!).toBeCloseTo(step, 9);
    }
  });
});

describe('niceDomain', () => {
  it('widens to whole steps', () => {
    expect(niceDomain(83.2, 191.4, 6)).toEqual([80, 200]);
    expect(niceDomain(100, 200, 5)).toEqual([100, 200]);
  });
});

describe('round2', () => {
  it('rounds to two decimals and has no negative zero', () => {
    expect(round2(1.005001)).toBe(1.01);
    expect(round2(12.3449)).toBe(12.34);
    expect(Object.is(round2(-0.001), 0)).toBe(true);
  });
});
