import { describe, expect, it } from 'vitest';
import { cmToFeetInches, feetInchesToCm, formatHeight, formatRange } from '../src/format';

describe('cm <-> feet and inches', () => {
  it('converts to whole inches', () => {
    expect(cmToFeetInches(177.8)).toEqual({ feet: 5, inches: 10 });
    expect(cmToFeetInches(152.4)).toEqual({ feet: 5, inches: 0 });
    expect(cmToFeetInches(100)).toEqual({ feet: 3, inches: 3 });
  });

  it('rounds 11.5 inches up into the next foot, never to 12 inches', () => {
    expect(cmToFeetInches(feetInchesToCm(5, 11.5))).toEqual({ feet: 6, inches: 0 });
    expect(cmToFeetInches(181.61)).toEqual({ feet: 6, inches: 0 });
    expect(cmToFeetInches(181.6)).toEqual({ feet: 5, inches: 11 });
    expect(cmToFeetInches(feetInchesToCm(5, 11.49))).toEqual({ feet: 5, inches: 11 });
    expect(cmToFeetInches(feetInchesToCm(5, 11.99))).toEqual({ feet: 6, inches: 0 });
  });

  it('never yields 12 inches anywhere from 60 to 220 cm', () => {
    for (let mm = 600; mm <= 2200; mm++) {
      const { feet, inches } = cmToFeetInches(mm / 10);
      expect(inches).toBeGreaterThanOrEqual(0);
      expect(inches).toBeLessThanOrEqual(11);
      expect(Math.abs(feetInchesToCm(feet, inches) - mm / 10)).toBeLessThanOrEqual(1.27 + 1e-6);
    }
  });

  it('converts back', () => {
    expect(feetInchesToCm(5, 10)).toBeCloseTo(177.8, 9);
    expect(feetInchesToCm(0, 1)).toBeCloseTo(2.54, 9);
  });
});

describe('formatHeight', () => {
  it('writes whole centimetres', () => {
    expect(formatHeight(178, 'cm')).toBe('178 cm');
    expect(formatHeight(177.5, 'cm')).toBe('178 cm');
    expect(formatHeight(177.49, 'cm')).toBe('177 cm');
  });

  it('writes feet and inches with prime and double prime', () => {
    expect(formatHeight(177.8, 'in')).toBe('5′10″');
    expect(formatHeight(182.88, 'in')).toBe('6′0″');
    expect(formatHeight(181.61, 'in')).toBe('6′0″');
    expect(formatHeight(177.8, 'in')).not.toMatch(/['"]/);
  });

  it('throws on a height that is not a positive number', () => {
    expect(() => formatHeight(Number.NaN, 'cm')).toThrow(RangeError);
    expect(() => formatHeight(-3, 'in')).toThrow(RangeError);
  });
});

describe('formatRange', () => {
  it('joins the ends with an en dash, the unit once for cm', () => {
    expect(formatRange(172.2, 183.7, 'cm')).toBe('172–184 cm');
    expect(formatRange(172.72, 182.88, 'in')).toBe('5′8″–6′0″');
  });
  it('writes one value when both ends round to the same', () => {
    expect(formatRange(177.6, 178.4, 'cm')).toBe('178 cm');
    expect(formatRange(177.5, 178.5, 'in')).toBe('5′10″');
  });
  it('puts the ends in order', () => {
    expect(formatRange(184, 172, 'cm')).toBe('172–184 cm');
  });
});
