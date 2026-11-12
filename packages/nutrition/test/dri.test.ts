import { describe, expect, it } from 'vitest';
import { ageBand, dailyTargets } from '../src/dri';

describe('ageBand', () => {
  it('puts ages in the DRI life-stage bands', () => {
    expect(ageBand(4)).toBe('4-8');
    expect(ageBand(8.99)).toBe('4-8');
    expect(ageBand(9)).toBe('9-13');
    expect(ageBand(13.9)).toBe('9-13');
    expect(ageBand(14)).toBe('14-18');
    expect(ageBand(18.99)).toBe('14-18');
    expect(ageBand(19)).toBe('19-30');
    expect(ageBand(31)).toBe('31-50');
    expect(ageBand(50.9)).toBe('31-50');
  });
  it('has no band under 4, from 51, or for a bad age', () => {
    expect(ageBand(3.9)).toBeNull();
    expect(ageBand(51)).toBeNull();
    expect(ageBand(Number.NaN)).toBeNull();
  });
});

describe('dailyTargets', () => {
  it('gives the RDAs for a 15-year-old girl', () => {
    expect(dailyTargets('female', 15)).toEqual({
      band: '14-18',
      protein_g: 46,
      proteinBasis: 'reference_weight',
      calcium_mg: 1300,
      vitd_ug: 15,
      vitd_iu: 600,
      iron_mg: 15,
      zinc_mg: 9,
    });
  });
  it('gives the RDAs for a 15-year-old boy', () => {
    const t = dailyTargets('male', 15)!;
    expect([t.protein_g, t.calcium_mg, t.iron_mg, t.zinc_mg]).toEqual([52, 1300, 11, 11]);
  });
  it('matches the published table in every band', () => {
    const rows: [Parameters<typeof dailyTargets>[0], number, number, number, number, number][] = [
      ['female', 6, 19, 1000, 10, 5],
      ['male', 6, 19, 1000, 10, 5],
      ['female', 11, 34, 1300, 8, 8],
      ['male', 11, 34, 1300, 8, 8],
      ['female', 25, 46, 1000, 18, 8],
      ['male', 25, 56, 1000, 8, 11],
      ['female', 40, 46, 1000, 18, 8],
      ['male', 40, 56, 1000, 8, 11],
    ];
    for (const [sex, age, protein, calcium, iron, zinc] of rows) {
      const t = dailyTargets(sex, age)!;
      expect([t.protein_g, t.calcium_mg, t.iron_mg, t.zinc_mg, t.vitd_iu, t.vitd_ug]).toEqual([protein, calcium, iron, zinc, 600, 15]);
    }
  });
  it('uses g/kg when a weight is given', () => {
    const t = dailyTargets('male', 15, 60)!;
    expect(t.protein_g).toBeCloseTo(51, 6);
    expect(t.proteinBasis).toBe('per_kg');
    expect(dailyTargets('female', 10, 40)!.protein_g).toBeCloseTo(38, 6);
    expect(dailyTargets('female', 30, 50)!.protein_g).toBeCloseTo(40, 6);
  });
  it('ignores a weight that is not a positive number', () => {
    expect(dailyTargets('male', 15, 0)!.proteinBasis).toBe('reference_weight');
    expect(dailyTargets('male', 15, Number.NaN)!.protein_g).toBe(52);
  });
  it('returns null outside 4-50', () => {
    expect(dailyTargets('male', 3)).toBeNull();
    expect(dailyTargets('female', 60)).toBeNull();
  });
});
