import { describe, expect, it } from 'vitest';
import { KR_COEFFICIENTS } from '../src/data/krCoefficients';
import { khamisRoche } from '../src/khamisRoche';
import { median, readCdc } from './fixtures';

const stat = readCdc('statage.csv');
const wt = readCdc('wtage.csv');
const adult = { male: median(stat, 'male', 20), female: median(stat, 'female', 20) };
const midParent = (adult.male + adult.female) / 2;

describe('Khamis-Roche coefficient table', () => {
  it('covers 4.0 to 17.5 in half years for both sexes', () => {
    for (const sex of ['male', 'female'] as const) {
      expect(KR_COEFFICIENTS[sex].map((r) => r[0])).toEqual(Array.from({ length: 28 }, (_, i) => 4 + i / 2));
    }
  });

  // The check that settles the weight-column scale: an average child of average parents
  // must come out near the average adult at every age. With the weight column ten times
  // smaller (as in one open table) children under 13 come out 4-17 cm too tall.
  it('predicts about the median adult for a median child of median parents, at every age', () => {
    const worst = { male: 0, female: 0 };
    for (const sex of ['male', 'female'] as const) {
      for (const [age] of KR_COEFFICIENTS[sex]) {
        const predicted = khamisRoche(sex, age, median(stat, sex, age), median(wt, sex, age), midParent);
        const off = predicted - adult[sex];
        worst[sex] = Math.max(worst[sex], Math.abs(off));
        expect(Math.abs(off), `${sex} ${age}: ${predicted.toFixed(1)} vs ${adult[sex].toFixed(1)}`).toBeLessThan(3);
      }
    }
    console.log('largest median-child offset, cm:', worst);
  });

  it('has no isolated jumps: each column changes smoothly from row to row', () => {
    for (const sex of ['male', 'female'] as const) {
      const rows = KR_COEFFICIENTS[sex];
      for (const col of [1, 2, 3, 4] as const) {
        const v = rows.map((r) => r[col]);
        const range = Math.max(...v) - Math.min(...v);
        for (let i = 1; i < v.length - 1; i++) {
          const second = Math.abs(v[i + 1]! - 2 * v[i]! + v[i - 1]!);
          expect(second / range, `${sex} col ${col} at age ${rows[i]![0]}`).toBeLessThan(0.12);
        }
      }
    }
  });

  it('taller child, taller parents and lighter child each raise the prediction', () => {
    for (const sex of ['male', 'female'] as const) {
      for (const age of [5, 9, 12]) {
        const h = median(stat, sex, age), w = median(wt, sex, age);
        const base = khamisRoche(sex, age, h, w, midParent);
        expect(khamisRoche(sex, age, h + 3, w, midParent)).toBeGreaterThan(base);
        expect(khamisRoche(sex, age, h, w, midParent + 3)).toBeGreaterThan(base);
        expect(khamisRoche(sex, age, h, w + 3, midParent)).toBeLessThan(base);
      }
    }
  });
});
