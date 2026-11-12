import { describe, expect, it } from 'vitest';
import { heightAtZ, normalCdf } from '@beanstalk/engine';
import { buildGrowthChart, PERCENTILES, type GrowthChartInput } from '../src/growthChart';
import { PUBLISHED } from '../src/assumptions';

const base: GrowthChartInput = {
  sex: 'male', ageFromYears: 2, ageToYears: 20, width: 360, height: 480,
  padding: { top: 16, right: 40, bottom: 32, left: 44 },
  measurements: [], unit: 'cm',
};

/** Every number in a path string. */
const numbers = (path: string): number[] => path.replace(/[MLZ]/g, ' ').trim().split(/[\s,]+/).filter(Boolean).map(Number);
/** [x, y] pairs of a path with no Z. */
const pairs = (path: string): [number, number][] => {
  const n = numbers(path);
  const out: [number, number][] = [];
  for (let i = 0; i < n.length; i += 2) out.push([n[i]!, n[i + 1]!]);
  return out;
};
const twoDecimals = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

describe('percentile z-scores', () => {
  it('are the standard normal quantiles of the seven CDC lines', () => {
    expect(PERCENTILES).toEqual([3, 10, 25, 50, 75, 90, 97]);
    for (const p of PERCENTILES) expect(100 * normalCdf(PUBLISHED.percentileZ[p])).toBeCloseTo(p, 3);
  });
});

describe('buildGrowthChart', () => {
  const chart = buildGrowthChart(base);

  it('lays the plot inside the padding', () => {
    expect(chart.plot).toEqual({ x: 44, y: 16, width: 276, height: 432 });
    expect(chart.width).toBe(360);
    expect(chart.height).toBe(480);
    expect(buildGrowthChart({ ...base, padding: 20 }).plot).toEqual({ x: 20, y: 20, width: 320, height: 440 });
  });

  it('draws the seven percentile curves, sampled every quarter year', () => {
    expect(chart.curves.map((c) => c.percentile)).toEqual([3, 10, 25, 50, 75, 90, 97]);
    for (const c of chart.curves) {
      expect(pairs(c.path).length).toBe(73); // 2, 2.25, ... 20
      expect(c.z).toBe(PUBLISHED.percentileZ[c.percentile]);
    }
  });

  it('writes paths that start with M and hold only finite numbers at two decimals', () => {
    const all = [...chart.curves.map((c) => c.path), ...chart.bands.map((b) => b.path)];
    for (const path of all) {
      expect(path.startsWith('M')).toBe(true);
      expect(path).toMatch(/^[MLZ0-9 .\-]+$/);
      const n = numbers(path);
      expect(n.length).toBeGreaterThan(0);
      for (const v of n) {
        expect(Number.isFinite(v)).toBe(true);
        expect(twoDecimals(v)).toBe(true);
      }
    }
  });

  it('puts each curve where the engine says the height is', () => {
    const p50 = chart.curves[3]!;
    const pts = pairs(p50.path);
    const [x0, y0] = pts[0]!;
    expect(x0).toBe(chart.plot.x);
    expect(chart.xScale.invert(x0)).toBeCloseTo(2, 6);
    expect(chart.yScale.invert(y0)).toBeCloseTo(heightAtZ('male', 2, 0), 0);
    const [x1, y1] = pts[pts.length - 1]!;
    expect(x1).toBe(chart.plot.x + chart.plot.width);
    expect(chart.yScale.invert(y1)).toBeCloseTo(heightAtZ('male', 20, 0), 0);
  });

  it('has a 50th percentile that never falls with age (y never rises on screen)', () => {
    for (const sex of ['male', 'female'] as const) {
      const pts = pairs(buildGrowthChart({ ...base, sex }).curves[3]!.path);
      for (let i = 1; i < pts.length; i++) {
        expect(pts[i]![0]).toBeGreaterThan(pts[i - 1]![0]);
        expect(pts[i]![1]).toBeLessThanOrEqual(pts[i - 1]![1]);
      }
    }
  });

  it('keeps the percentiles in order at every age: the 3rd below the 97th, each below the next', () => {
    for (const sex of ['male', 'female'] as const) {
      const curves = buildGrowthChart({ ...base, sex }).curves.map((c) => pairs(c.path));
      for (let i = 0; i < 73; i++) {
        for (let k = 1; k < curves.length; k++) {
          expect(curves[k]![i]![1]).toBeLessThan(curves[k - 1]![i]![1]); // higher percentile = smaller y
        }
        expect(curves[6]![i]![1]).toBeLessThan(curves[0]![i]![1]);
      }
    }
  });

  it('keeps every curve inside the plot area', () => {
    const { x, y, width, height } = chart.plot;
    for (const c of chart.curves) {
      for (const [px, py] of pairs(c.path)) {
        expect(px).toBeGreaterThanOrEqual(x);
        expect(px).toBeLessThanOrEqual(x + width);
        expect(py).toBeGreaterThanOrEqual(y);
        expect(py).toBeLessThanOrEqual(y + height);
      }
    }
  });

  it('draws six closed bands between neighbouring curves', () => {
    expect(chart.bands.map((b) => [b.fromPercentile, b.toPercentile])).toEqual([[3, 10], [10, 25], [25, 50], [50, 75], [75, 90], [90, 97]]);
    for (const [k, band] of chart.bands.entries()) {
      expect(band.path.endsWith('Z')).toBe(true);
      const pts = pairs(band.path.slice(0, -1));
      expect(pts.length).toBe(146);
      // Upper curve left to right, then the lower curve right to left.
      expect(pts.slice(0, 73)).toEqual(pairs(chart.curves[k + 1]!.path));
      expect(pts.slice(73)).toEqual(pairs(chart.curves[k]!.path).reverse());
    }
  });

  it('labels each curve at its right-hand end', () => {
    expect(chart.curves.map((c) => c.label.text)).toEqual(['3rd', '10th', '25th', '50th', '75th', '90th', '97th']);
    for (const c of chart.curves) {
      const end = pairs(c.path).at(-1)!;
      expect(c.label.y).toBe(end[1]);
      expect(c.label.x).toBeGreaterThan(end[0]);
      expect(c.label.x).toBeLessThanOrEqual(chart.width);
    }
  });

  it('ticks the age axis in whole years', () => {
    expect(chart.xTicks.map((t) => t.label)).toEqual(['2', '4', '6', '8', '10', '12', '14', '16', '18', '20']);
    expect(chart.xTicks[0]!.x).toBe(44);
    expect(chart.xTicks.at(-1)!.x).toBe(320);
    expect(chart.xTicks.every((t) => t.y === chart.plot.y + chart.plot.height)).toBe(true);
  });

  it('ticks the height axis in round centimetres inside the plot', () => {
    const c = buildGrowthChart({ ...base, ageFromYears: 4 });
    expect(c.yDomainCm).toEqual([80, 200]);
    expect(c.yTicks.map((t) => t.label)).toEqual(['80', '100', '120', '140', '160', '180', '200']);
    expect(c.yTicks[0]!.y).toBe(448);
    expect(c.yTicks.at(-1)!.y).toBe(16);
    expect(c.yTicks.every((t) => t.x === c.plot.x)).toBe(true);
    // From age 2 the 3rd percentile starts just under 80 cm, so the axis takes one more step down.
    expect(chart.yDomainCm).toEqual([60, 200]);
  });

  it('ticks the height axis in feet and inches when asked', () => {
    const c = buildGrowthChart({ ...base, unit: 'in' });
    expect(c.yTicks.map((t) => t.label)).toEqual(['2′6″', '3′0″', '3′6″', '4′0″', '4′6″', '5′0″', '5′6″', '6′0″', '6′6″']);
    expect(c.yDomainCm[0]).toBeCloseTo(30 * 2.54, 9);
    expect(c.yDomainCm[1]).toBeCloseTo(78 * 2.54, 9);
    for (const t of c.yTicks) expect(t.valueCm / 2.54 % 6).toBeCloseTo(0, 6);
    // The curves are the same people in either unit: only the axis differs.
    expect(c.curves[3]!.label.text).toBe('50th');
  });

  it('maps measurements to pixels in age order and joins them', () => {
    const c = buildGrowthChart({ ...base, ageFromYears: 4, measurements: [{ ageYears: 12, heightCm: 140 }, { ageYears: 4, heightCm: 80 }, { ageYears: 20, heightCm: 200 }] });
    expect(c.points).toEqual([
      { x: 44, y: 448, ageYears: 4, heightCm: 80 },
      { x: 182, y: 232, ageYears: 12, heightCm: 140 },
      { x: 320, y: 16, ageYears: 20, heightCm: 200 },
    ]);
    expect(c.measurementPath).toBe('M44 448 L182 232 L320 16');
  });

  it('has no measurement path for fewer than two points, and drops points outside the ages shown', () => {
    expect(chart.points).toEqual([]);
    expect(chart.measurementPath).toBeNull();
    const c = buildGrowthChart({ ...base, ageFromYears: 8, ageToYears: 14, measurements: [{ ageYears: 7, heightCm: 120 }, { ageYears: 10, heightCm: 138 }] });
    expect(c.points.length).toBe(1);
    expect(c.measurementPath).toBeNull();
  });

  it('stretches the height axis to hold a measurement beyond the curves', () => {
    const c = buildGrowthChart({ ...base, measurements: [{ ageYears: 16, heightCm: 207 }] });
    expect(c.yDomainCm[1]).toBeGreaterThanOrEqual(207);
    expect(c.points[0]!.y).toBeGreaterThanOrEqual(c.plot.y);
  });

  it('has no prediction marker unless a prediction is given', () => {
    expect(chart.prediction).toBeNull();
  });

  it('marks a prediction at age 20 inside the plot area, low below point below high', () => {
    for (const unit of ['cm', 'in'] as const) {
      const c = buildGrowthChart({ ...base, unit, ageFromYears: 8, ageToYears: 16, prediction: { lowCm: 171, pointCm: 176.5, highCm: 182 } });
      const m = c.prediction!;
      expect(m.ageYears).toBe(20);
      expect(c.xDomain).toEqual([8, 20]); // the axis is carried on to 20 so the marker has somewhere to sit
      const { x, y, width, height } = c.plot;
      expect(m.x).toBeGreaterThanOrEqual(x);
      expect(m.x).toBeLessThanOrEqual(x + width);
      for (const py of [m.yLow, m.yPoint, m.yHigh]) {
        expect(py).toBeGreaterThanOrEqual(y);
        expect(py).toBeLessThanOrEqual(y + height);
      }
      expect(m.yHigh).toBeLessThan(m.yPoint);
      expect(m.yPoint).toBeLessThan(m.yLow);
      expect(c.yScale.invert(m.yPoint)).toBeCloseTo(176.5, 0);
      expect(m.barPath).toBe(`M${m.x} ${m.yLow} L${m.x} ${m.yHigh}`);
      expect(m.point).toEqual({ x: m.x, y: m.yPoint });
    }
  });

  it('labels the prediction in the chart\'s unit', () => {
    const p = { lowCm: 172.72, pointCm: 177.8, highCm: 182.88 };
    expect(buildGrowthChart({ ...base, prediction: p }).prediction!.labels).toEqual({ low: '173 cm', point: '178 cm', high: '183 cm', range: '173–183 cm' });
    expect(buildGrowthChart({ ...base, unit: 'in', prediction: p }).prediction!.labels).toEqual({
      low: '5′8″', point: '5′10″', high: '6′0″', range: '5′8″–6′0″',
    });
  });

  it('stretches the height axis to hold a prediction beyond the curves', () => {
    const c = buildGrowthChart({ ...base, sex: 'female', prediction: { lowCm: 180, pointCm: 186, highCm: 192 } });
    expect(c.yDomainCm[1]).toBeGreaterThanOrEqual(192);
    expect(c.prediction!.yHigh).toBeGreaterThanOrEqual(c.plot.y);
  });

  it('clamps the ages to what the CDC curves cover and ends a curve exactly at an off-grid age', () => {
    const c = buildGrowthChart({ ...base, ageFromYears: 0, ageToYears: 25 });
    expect(c.xDomain).toEqual([2, 20]);
    const odd = buildGrowthChart({ ...base, ageFromYears: 10, ageToYears: 12.1 });
    const pts = pairs(odd.curves[0]!.path);
    expect(pts.length).toBe(10); // 10, 10.25 ... 12, then 12.1
    expect(pts.at(-1)![0]).toBe(odd.plot.x + odd.plot.width);
  });

  it('throws when there is nothing to draw', () => {
    expect(() => buildGrowthChart({ ...base, ageFromYears: 12, ageToYears: 12 })).toThrow(RangeError);
    expect(() => buildGrowthChart({ ...base, width: 60 })).toThrow(RangeError);
    expect(() => buildGrowthChart({ ...base, measurements: [{ ageYears: 10, heightCm: Number.NaN }] })).toThrow(RangeError);
  });

  it('gives the same chart for the same input', () => {
    expect(JSON.stringify(buildGrowthChart(base))).toBe(JSON.stringify(buildGrowthChart(base)));
  });

  it('matches the snapshot of a small chart', () => {
    const small = buildGrowthChart({
      sex: 'female', ageFromYears: 19, ageToYears: 20, width: 200, height: 120, padding: 20,
      measurements: [{ ageYears: 19.2, heightCm: 162.5 }, { ageYears: 19.8, heightCm: 163 }],
      prediction: { lowCm: 161, pointCm: 163.5, highCm: 166 }, unit: 'cm',
    });
    const { xScale, yScale, ...data } = small;
    expect(data).toMatchSnapshot();
  });
});
