import { describe, expect, it } from 'vitest';
import { agePages, agePath, ageSlug, band, fastestTeenYear, medianCm, neighbours, parseAgeSlug, percentileRows, yearlyGrowth } from './ages';
import { CHART, curvePath, curves, xFor, yFor } from './chart';

describe('age pages', () => {
  it('lists 38 unique pages', () => {
    const pages = agePages();
    expect(pages).toHaveLength(38);
    expect(new Set(pages.map((p) => p.slug)).size).toBe(38);
    expect(pages[0]).toEqual({ sex: 'male', age: 2, slug: '2-year-old-boy', word: 'boy' });
    expect(pages[37]).toEqual({ sex: 'female', age: 20, slug: '20-year-old-girl', word: 'girl' });
  });
  it('round-trips slugs', () => {
    for (const p of agePages()) expect(parseAgeSlug(p.slug)).toEqual({ sex: p.sex, age: p.age });
    expect(ageSlug('female', 12)).toBe('12-year-old-girl');
    expect(agePath('male', 9)).toBe('/average-height/9-year-old-boy/');
    for (const bad of ['1-year-old-boy', '21-year-old-girl', '12-year-old-child', 'x']) expect(parseAgeSlug(bad)).toBeNull();
  });
  it('gives seven rising CDC percentiles', () => {
    for (const p of agePages()) {
      const rows = percentileRows(p.sex, p.age);
      expect(rows.map((r) => r.p)).toEqual([3, 10, 25, 50, 75, 90, 97]);
      for (let i = 1; i < rows.length; i++) expect(rows[i]!.cm).toBeGreaterThan(rows[i - 1]!.cm);
    }
  });
  it('matches printed CDC medians', () => {
    // CDC 2000 stature-for-age, 50th percentile.
    expect(medianCm('male', 10)).toBeCloseTo(138.4, 0);
    expect(medianCm('female', 10)).toBeCloseTo(138.2, 0);
    expect(medianCm('male', 20)).toBeCloseTo(176.8, 0);
    expect(medianCm('female', 20)).toBeCloseTo(163.3, 0);
  });
  it('works out yearly growth from the medians, with no figure past the table', () => {
    expect(yearlyGrowth('male', 2).before).toBeNull();
    expect(yearlyGrowth('male', 20).after).toBeNull();
    const g = yearlyGrowth('female', 10);
    expect(g.before).toBeCloseTo(medianCm('female', 10) - medianCm('female', 9), 9);
    expect(g.after).toBeCloseTo(medianCm('female', 11) - medianCm('female', 10), 9);
    expect(yearlyGrowth('female', 19).after!).toBeLessThan(0.5);
  });
  it('finds the fastest teen year earlier in girls than boys', () => {
    expect(fastestTeenYear('female').fromAge).toBeLessThan(fastestTeenYear('male').fromAge);
  });
  it('bands ages by sex', () => {
    expect(band('male', 3)).toBe('early-childhood');
    expect(band('female', 7)).toBe('pre-puberty');
    expect(band('female', 8)).toBe('puberty');
    expect(band('male', 8)).toBe('pre-puberty');
    expect(band('male', 16)).toBe('puberty');
    expect(band('female', 15)).toBe('late-teens');
    expect(band('male', 17)).toBe('late-teens');
  });
  it('links neighbours and stops at the ends', () => {
    expect(neighbours('male', 2).prev).toBeNull();
    expect(neighbours('male', 20).next).toBeNull();
    const n = neighbours('female', 12);
    expect(n.prev?.slug).toBe('11-year-old-girl');
    expect(n.next?.slug).toBe('13-year-old-girl');
    expect(n.other.slug).toBe('12-year-old-boy');
  });
});

describe('chart geometry', () => {
  it('maps the axes to the plot box', () => {
    expect(xFor(CHART.minAge)).toBe(CHART.left);
    expect(xFor(CHART.maxAge)).toBe(CHART.width - CHART.right);
    expect(yFor(CHART.minCm)).toBe(CHART.height - CHART.bottom);
    expect(yFor(CHART.maxCm)).toBe(CHART.top);
  });
  it('keeps off-chart heights inside the box', () => {
    expect(yFor(20)).toBe(CHART.height - CHART.bottom);
    expect(yFor(260)).toBe(CHART.top);
  });
  it('draws each curve from age 2 to 20 inside the box', () => {
    for (const sex of ['male', 'female'] as const) {
      const cs = curves(sex);
      expect(cs).toHaveLength(7);
      for (const c of cs) {
        expect(c.d.startsWith(`M${CHART.left} `)).toBe(true);
        const pts = c.d.split(/[ML]/).filter(Boolean).map((s) => s.split(' ').map(Number));
        expect(pts).toHaveLength(37);
        expect(pts[36]![0]).toBe(CHART.width - CHART.right);
        for (const [x, y] of pts) {
          expect(x).toBeGreaterThanOrEqual(CHART.left);
          expect(y).toBeGreaterThan(CHART.top);
          expect(y).toBeLessThan(CHART.height - CHART.bottom);
        }
      }
    }
    expect(curvePath('male', 0)).not.toContain('NaN');
  });
});
