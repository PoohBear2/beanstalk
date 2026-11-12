/**
 * CDC stature-for-age chart geometry, shared by the server (curves) and the browser (the point).
 * Local helper: packages/chart-geometry was not ready when this was written.
 */
import { heightAtZ, type Sex } from '@beanstalk/engine';
import { PERCENTILES } from './ages';

export const CHART = {
  width: 480,
  height: 360,
  left: 40,
  right: 36,
  top: 12,
  bottom: 46,
  minAge: 2,
  maxAge: 20,
  minCm: 70,
  maxCm: 200,
} as const;

export const xFor = (ageYears: number): number =>
  CHART.left + ((ageYears - CHART.minAge) / (CHART.maxAge - CHART.minAge)) * (CHART.width - CHART.left - CHART.right);

export const yFor = (cm: number): number => {
  const clamped = Math.min(Math.max(cm, CHART.minCm), CHART.maxCm);
  return CHART.height - CHART.bottom - ((clamped - CHART.minCm) / (CHART.maxCm - CHART.minCm)) * (CHART.height - CHART.top - CHART.bottom);
};

const r1 = (n: number): string => n.toFixed(1).replace(/\.0$/, '');

/** SVG path of one percentile curve, a point every half year. */
export function curvePath(sex: Sex, z: number, step = 0.5): string {
  let d = '';
  for (let age: number = CHART.minAge; age <= CHART.maxAge + 1e-9; age += step) {
    d += `${d ? 'L' : 'M'}${r1(xFor(age))} ${r1(yFor(heightAtZ(sex, age, z)))}`;
  }
  return d;
}

export interface Curve { p: number; d: string; labelY: number }

export function curves(sex: Sex): Curve[] {
  return PERCENTILES.map(({ p, z }) => ({ p, d: curvePath(sex, z), labelY: yFor(heightAtZ(sex, CHART.maxAge, z)) }));
}

export const AGE_TICKS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20] as const;
export const CM_TICKS = [80, 100, 120, 140, 160, 180, 200] as const;
