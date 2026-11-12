import { formatHeight } from './format';
import type { HeightUnit } from './types';

export interface RangeBarInput {
  /** The wide range before anything is known about the person. */
  prior: { lowCm: number; highCm: number };
  /** The range now; pointCm marks the estimate inside it. */
  current: { lowCm: number; highCm: number; pointCm?: number };
  unit: HeightUnit;
}

export interface RangeBarSegment {
  /** Left edge and width as fractions of the bar, 0-1. */
  start: number;
  width: number;
}

export interface RangeBarTick {
  position: number;
  valueCm: number;
  label: string;
  role: 'prior_low' | 'prior_high' | 'current_low' | 'current_high';
}

export interface RangeBar {
  /** What 0 and 1 stand for: the prior range, widened if the current one reaches outside it. */
  domainCm: [number, number];
  prior: RangeBarSegment;
  current: RangeBarSegment;
  /** Position of the estimate, when given. */
  point: number | null;
  /** Ends of both ranges, left to right; where a prior end and a current end coincide, only the current one. */
  ticks: RangeBarTick[];
  /** How much narrower the current range is than the prior one, 0-1 (0.75 = a quarter of the width is left). */
  narrowedBy: number;
}

/** The "narrowing range" visual: the current range drawn inside the prior one, as fractions of one bar. */
export function buildRangeBar({ prior, current, unit }: RangeBarInput): RangeBar {
  const values = [prior.lowCm, prior.highCm, current.lowCm, current.highCm, ...(current.pointCm === undefined ? [] : [current.pointCm])];
  if (!values.every(Number.isFinite)) throw new RangeError('A range end is not a number');
  if (!(prior.lowCm < prior.highCm) || current.lowCm > current.highCm) throw new RangeError('A range runs from low to high');

  const lo = Math.min(prior.lowCm, current.lowCm);
  const hi = Math.max(prior.highCm, current.highCm);
  const at = (cm: number): number => round4(Math.min(1, Math.max(0, (cm - lo) / (hi - lo))));
  const segment = (r: { lowCm: number; highCm: number }): RangeBarSegment => ({ start: at(r.lowCm), width: round4(at(r.highCm) - at(r.lowCm)) });

  const ends: RangeBarTick[] = [
    tick(current.lowCm, 'current_low'), tick(current.highCm, 'current_high'),
    tick(prior.lowCm, 'prior_low'), tick(prior.highCm, 'prior_high'),
  ];
  const ticks: RangeBarTick[] = [];
  for (const t of ends) if (!ticks.some((kept) => kept.position === t.position)) ticks.push(t);
  ticks.sort((a, b) => a.position - b.position);

  return {
    domainCm: [lo, hi],
    prior: segment(prior),
    current: segment(current),
    point: current.pointCm === undefined ? null : at(current.pointCm),
    ticks,
    narrowedBy: round4(Math.min(1, Math.max(0, 1 - (current.highCm - current.lowCm) / (prior.highCm - prior.lowCm)))),
  };

  function tick(valueCm: number, role: RangeBarTick['role']): RangeBarTick {
    return { position: at(valueCm), valueCm, label: formatHeight(valueCm, unit), role };
  }
}

/** Fractions of a bar keep four decimals: two would be a 1% step, visible on a wide bar. */
function round4(n: number): number {
  const r = Math.round(n * 10000) / 10000;
  return r === 0 ? 0 : r;
}
