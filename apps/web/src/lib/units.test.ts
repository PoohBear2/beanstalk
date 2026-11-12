import { describe, expect, it } from 'vitest';
import { cmToFtIn, formatCm, formatFtIn, formatHeight, formatLength, ftInToCm, loadUnit, saveUnit, UNIT_KEY } from './units';

describe('unit conversion', () => {
  it('turns feet and inches into cm', () => {
    expect(ftInToCm(5, 0)).toBeCloseTo(152.4, 6);
    expect(ftInToCm(5, 7.5)).toBeCloseTo(171.45, 6);
    expect(ftInToCm(0, 60)).toBeCloseTo(152.4, 6);
  });
  it('turns cm into feet and inches', () => {
    expect(cmToFtIn(152.4)).toEqual({ ft: 5, inch: 0 });
    expect(cmToFtIn(175)).toEqual({ ft: 5, inch: 8.9 });
  });
  it('never shows 12 inches', () => {
    // 182.8 cm is 71.97 in: rounds to 6 ft 0 in, not 5 ft 12 in.
    expect(cmToFtIn(182.8)).toEqual({ ft: 6, inch: 0 });
    expect(formatFtIn(182.8)).toBe('6 ft 0 in');
  });
  it('round-trips within a millimetre', () => {
    for (let cm = 80; cm <= 210; cm += 3.7) {
      const { ft, inch } = cmToFtIn(cm);
      expect(Math.abs(ftInToCm(ft, inch) - cm)).toBeLessThan(0.13);
    }
  });
  it('formats both units, chosen one first', () => {
    expect(formatCm(152.44)).toBe('152.4 cm');
    expect(formatHeight(152.4, 'cm')).toBe('152.4 cm (5 ft 0 in)');
    expect(formatHeight(175, 'ftin')).toBe('5 ft 8.9 in (175.0 cm)');
    expect(formatLength(6.6, 'cm')).toBe('6.6 cm (2.6 in)');
    expect(formatLength(5.08, 'ftin')).toBe('2 in (5.1 cm)');
  });
});

describe('saved unit', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('defaults to cm and remembers ft/in', () => {
    const s = memory();
    expect(loadUnit(s)).toBe('cm');
    saveUnit('ftin', s);
    expect(s.getItem(UNIT_KEY)).toBe('ftin');
    expect(loadUnit(s)).toBe('ftin');
  });
  it('survives storage that throws', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadUnit(broken)).toBe('cm');
    expect(() => saveUnit('ftin', broken)).not.toThrow();
  });
  it('ignores junk in storage', () => {
    const s = memory();
    s.setItem(UNIT_KEY, 'furlongs');
    expect(loadUnit(s)).toBe('cm');
  });
});
