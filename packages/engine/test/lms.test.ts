import { describe, expect, it } from 'vitest';
import { heightAtZ, heightPercentile, heightZ, statureLms } from '../src/lms';
import { normalCdf } from '../src/normal';
import { readCdc } from './fixtures';

const rows = readCdc('statage.csv');

describe('CDC stature-for-age', () => {
  it('has every tabulated row for both sexes, 24-240 months', () => {
    expect(rows.length).toBe(436);
    expect(rows.filter((r) => r.sex === 'male')[0]!.agemos).toBe(24);
    expect(rows[rows.length - 1]!.agemos).toBe(240);
  });

  it('returns the tabulated L, M, S at tabulated ages', () => {
    for (const r of rows) {
      const lms = statureLms(r.sex, r.agemos / 12);
      expect(lms.M).toBeCloseTo(r.M, 6);
      expect(lms.L).toBeCloseTo(r.L, 6);
      expect(lms.S).toBeCloseTo(r.S, 6);
    }
  });

  it("reproduces CDC's own 3rd, 50th and 97th percentile columns", () => {
    for (const r of rows) {
      const age = r.agemos / 12;
      expect(heightPercentile(r.sex, age, r.P50)).toBeCloseTo(50, 3);
      expect(heightPercentile(r.sex, age, r.P3)).toBeCloseTo(3, 2);
      expect(heightPercentile(r.sex, age, r.P97)).toBeCloseTo(97, 2);
    }
  });

  it('round-trips height -> z -> height', () => {
    for (const z of [-2.5, -1, 0, 0.7, 2.2]) {
      for (const age of [2, 7.25, 13.4, 19.9]) {
        for (const sex of ['male', 'female'] as const) {
          expect(heightZ(sex, age, heightAtZ(sex, age, z))).toBeCloseTo(z, 9);
        }
      }
    }
  });

  it('normal CDF matches known values', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 7);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 4);
    expect(normalCdf(-1.6448536)).toBeCloseTo(0.05, 5);
  });
});
