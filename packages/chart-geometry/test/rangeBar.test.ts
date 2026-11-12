import { describe, expect, it } from 'vitest';
import { buildRangeBar } from '../src/rangeBar';

describe('buildRangeBar', () => {
  const bar = buildRangeBar({ prior: { lowCm: 160, highCm: 200 }, current: { lowCm: 172, highCm: 182, pointCm: 177 }, unit: 'cm' });

  it('lays the prior range across the whole bar and the current range inside it', () => {
    expect(bar.domainCm).toEqual([160, 200]);
    expect(bar.prior).toEqual({ start: 0, width: 1 });
    expect(bar.current).toEqual({ start: 0.3, width: 0.25 });
    expect(bar.point).toBe(0.425);
  });

  it('says how much narrower the current range is', () => {
    expect(bar.narrowedBy).toBe(0.75);
  });

  it('labels the ends of both ranges, left to right', () => {
    expect(bar.ticks).toEqual([
      { position: 0, valueCm: 160, label: '160 cm', role: 'prior_low' },
      { position: 0.3, valueCm: 172, label: '172 cm', role: 'current_low' },
      { position: 0.55, valueCm: 182, label: '182 cm', role: 'current_high' },
      { position: 1, valueCm: 200, label: '200 cm', role: 'prior_high' },
    ]);
  });

  it('labels in feet and inches', () => {
    const b = buildRangeBar({ prior: { lowCm: 152.4, highCm: 193.04 }, current: { lowCm: 172.72, highCm: 182.88 }, unit: 'in' });
    expect(b.ticks.map((t) => t.label)).toEqual(['5′0″', '5′8″', '6′0″', '6′4″']);
    expect(b.point).toBeNull();
  });

  it('is a full bar with no narrowing before anything is known', () => {
    const b = buildRangeBar({ prior: { lowCm: 160, highCm: 200 }, current: { lowCm: 160, highCm: 200 }, unit: 'cm' });
    expect(b.current).toEqual({ start: 0, width: 1 });
    expect(b.narrowedBy).toBe(0);
    expect(b.ticks.map((t) => t.role)).toEqual(['current_low', 'current_high']);
  });

  it('widens the bar when the current range pokes out of the prior one', () => {
    const b = buildRangeBar({ prior: { lowCm: 160, highCm: 180 }, current: { lowCm: 175, highCm: 185 }, unit: 'cm' });
    expect(b.domainCm).toEqual([160, 185]);
    expect(b.prior).toEqual({ start: 0, width: 0.8 });
    expect(b.current).toEqual({ start: 0.6, width: 0.4 });
    for (const r of [b.prior, b.current]) {
      expect(r.start).toBeGreaterThanOrEqual(0);
      expect(r.start + r.width).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('never reports negative narrowing', () => {
    const b = buildRangeBar({ prior: { lowCm: 170, highCm: 180 }, current: { lowCm: 165, highCm: 185 }, unit: 'cm' });
    expect(b.narrowedBy).toBe(0);
  });

  it('throws on a range that is upside down, empty or not a number', () => {
    expect(() => buildRangeBar({ prior: { lowCm: 200, highCm: 160 }, current: { lowCm: 172, highCm: 182 }, unit: 'cm' })).toThrow(RangeError);
    expect(() => buildRangeBar({ prior: { lowCm: 170, highCm: 170 }, current: { lowCm: 170, highCm: 170 }, unit: 'cm' })).toThrow(RangeError);
    expect(() => buildRangeBar({ prior: { lowCm: 160, highCm: 200 }, current: { lowCm: Number.NaN, highCm: 182 }, unit: 'cm' })).toThrow(RangeError);
  });
});
