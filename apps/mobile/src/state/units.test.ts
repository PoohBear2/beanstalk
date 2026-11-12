import { describe, expect, it } from 'vitest';
import { cmFromFtIn, formatHeight, formatPercentile, formatRange, ftInFromCm, ordinal } from './units';

describe('units', () => {
  it('feet and inches round to whole inches and never show 12 inches', () => {
    expect(ftInFromCm(182.4)).toEqual({ ft: 6, inches: 0 }); // 71.8 in
    expect(ftInFromCm(181.5)).toEqual({ ft: 5, inches: 11 });
    expect(cmFromFtIn(5, 10)).toBeCloseTo(177.8, 6);
    expect(formatHeight(177.8, 'in')).toBe('5′10″');
    expect(formatHeight(177.8, 'cm')).toBe('178 cm');
  });
  it('ranges and percentiles read naturally', () => {
    expect(formatRange(170.2, 180.7, 'cm')).toBe('170–181 cm');
    expect(formatRange(170.2, 180.7, 'in')).toBe('5′7″ – 5′11″');
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st']);
    expect(formatPercentile(0.2)).toBe('1st');
    expect(formatPercentile(99.9)).toBe('99th');
    expect(formatPercentile(50.4)).toBe('50th');
  });
});
