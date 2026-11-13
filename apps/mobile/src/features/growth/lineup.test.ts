import { describe, expect, it } from 'vitest';
import { lineupBars, placeInHundred } from './lineup';

describe('lineup', () => {
  it('scales every bar to the tallest and marks the adult range', () => {
    const bars = lineupBars({ nowCm: 165, lowCm: 168, highCm: 183, pointCm: 176, motherCm: 163, fatherCm: 178 });
    expect(bars.map((b) => b.key)).toEqual(['mother', 'father', 'now', 'adult']);
    expect(bars[3]!.height).toBe(1);
    const base = 163 * 0.55;
    expect(bars[3]!.rangeFrom).toBeCloseTo((168 - base) / (183 - base), 9);
    expect(bars[3]!.cm).toBe(176);
    expect(bars[1]!.height).toBeCloseTo((178 - base) / (183 - base), 9);
    expect(bars[2]!.height).toBeLessThan(bars[1]!.height); // 165 now is visibly under Dad's 178
    for (const b of bars) expect(b.height).toBeGreaterThan(0.5);
  });
  it('works without parents or an estimate', () => {
    expect(lineupBars({ nowCm: 140 })).toEqual([{ key: 'now', cm: 140, height: 1 }]);
    expect(lineupBars({ nowCm: 140, fatherCm: 180 }).map((b) => b.key)).toEqual(['father', 'now']);
  });
  it('places a child among a hundred', () => {
    expect(placeInHundred(38.2)).toBe(38);
    expect(placeInHundred(0.1)).toBe(1);
    expect(placeInHundred(99.9)).toBe(100);
  });
});
