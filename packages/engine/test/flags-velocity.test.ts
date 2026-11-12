import { describe, expect, it } from 'vitest';
import { heightAtZ } from '../src/lms';
import { redFlags } from '../src/redFlags';
import { heightVelocity } from '../src/velocity';
import type { PredictInput } from '../src/types';

const measured = (cm: number) => ({ cm, source: 'measured' as const });
const typical: PredictInput = { sex: 'male', ageYears: 9, heightCm: heightAtZ('male', 9, 0), weightKg: 29, mother: measured(163), father: measured(177), puberty: 'not_started' };

describe('red flags', () => {
  it('raises nothing for a typical child', () => {
    expect(redFlags(typical, 5.8)).toEqual([]);
  });
  it('short for age below -2 SD only', () => {
    expect(redFlags({ ...typical, heightCm: heightAtZ('male', 9, -2.1), mother: undefined })).toContain('short_for_age');
    expect(redFlags({ ...typical, heightCm: heightAtZ('male', 9, -1.9), mother: undefined })).not.toContain('short_for_age');
  });
  it('slow growth under 5 cm/year, from age 5, before puberty', () => {
    expect(redFlags(typical, 4.2)).toContain('slow_growth');
    expect(redFlags(typical, 5.0)).not.toContain('slow_growth');
    expect(redFlags({ ...typical, ageYears: 4, heightCm: heightAtZ('male', 4, 0) }, 4.2)).not.toContain('slow_growth');
    expect(redFlags({ ...typical, ageYears: 15, heightCm: heightAtZ('male', 15, 0), puberty: 'mostly_done' }, 2)).not.toContain('slow_growth');
  });
  it('far below the family target: projection more than 10 cm under mid-parental', () => {
    const tallParents = { mother: measured(175), father: measured(190) };
    expect(redFlags({ ...typical, ...tallParents, heightCm: heightAtZ('male', 9, -1.2) })).toContain('far_below_family');
    expect(redFlags({ ...typical, ...tallParents, heightCm: heightAtZ('male', 9, 0.8) })).not.toContain('far_below_family');
  });
  it('late and early puberty by sex', () => {
    expect(redFlags({ ...typical, ageYears: 14.1, heightCm: 160 })).toContain('late_puberty');
    expect(redFlags({ ...typical, ageYears: 13.5, heightCm: 156 })).not.toContain('late_puberty');
    expect(redFlags({ ...typical, sex: 'female', ageYears: 13.1, heightCm: 157 })).toContain('late_puberty');
    expect(redFlags({ ...typical, sex: 'female', ageYears: 7.5, heightCm: 124, puberty: 'in_progress' })).toContain('early_puberty');
    expect(redFlags({ ...typical, ageYears: 8.9, heightCm: 133, puberty: 'in_progress' })).toContain('early_puberty');
    expect(redFlags({ ...typical, ageYears: 9.5, heightCm: 136, puberty: 'in_progress' })).not.toContain('early_puberty');
  });
});

describe('height velocity', () => {
  it('needs two measurements at least six months apart', () => {
    expect(heightVelocity([])).toBeNull();
    expect(heightVelocity([{ ageYears: 10, heightCm: 138 }])).toBeNull();
    expect(heightVelocity([{ ageYears: 10, heightCm: 138 }, { ageYears: 10.3, heightCm: 140 }])).toBeNull();
  });
  it('is cm per year over the pair closest to a year apart', () => {
    const v = heightVelocity([
      { ageYears: 9.0, heightCm: 132.0 },
      { ageYears: 10.02, heightCm: 138.0 },
      { ageYears: 10.9, heightCm: 143.1 },
      { ageYears: 11.0, heightCm: 143.6 },
    ])!;
    expect(v.intervalYears).toBeCloseTo(0.98, 6);
    expect(v.cmPerYear).toBeCloseTo(5.6 / 0.98, 6);
  });
  it('accepts measurements in any order', () => {
    const v = heightVelocity([{ ageYears: 11, heightCm: 144 }, { ageYears: 10.4, heightCm: 141 }])!;
    expect(v.cmPerYear).toBeCloseTo(5, 6);
  });
});
