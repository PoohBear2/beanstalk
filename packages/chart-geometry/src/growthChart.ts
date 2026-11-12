import { CM_PER_IN, LMS_MAX_AGE_YEARS, LMS_MIN_AGE_YEARS, heightAtZ, type Sex } from '@beanstalk/engine';
import { ASSUMED, PUBLISHED } from './assumptions';
import { formatHeight, formatRange } from './format';
import { areaPath, linePath } from './path';
import { linearScale, niceDomain, niceStep, round2, ticksAtStep, widenToStep, type LinearScale } from './scale';
import type { HeightUnit, Padding, Point, Rect } from './types';

export type Percentile = 3 | 10 | 25 | 50 | 75 | 90 | 97;
export const PERCENTILES: readonly Percentile[] = [3, 10, 25, 50, 75, 90, 97];

export interface GrowthChartInput {
  sex: Sex;
  ageFromYears: number;
  ageToYears: number;
  /** Size of the whole drawing, px. */
  width: number;
  height: number;
  /** Space around the plot area for axes and labels, px. */
  padding: number | Padding;
  measurements: readonly { ageYears: number; heightCm: number }[];
  /** Adult-height estimate with its range, drawn at age 20. */
  prediction?: { lowCm: number; pointCm: number; highCm: number };
  unit: HeightUnit;
}

export interface PercentileCurve {
  percentile: Percentile;
  z: number;
  path: string;
  /** Where to write the label: just right of the curve's end, at its height. Text is "3rd" ... "97th". */
  label: { x: number; y: number; text: string };
}

export interface PercentileBand {
  fromPercentile: Percentile;
  toPercentile: Percentile;
  /** Closed path between the two curves. */
  path: string;
}

export interface XTick { value: number; x: number; y: number; label: string }
export interface YTick { valueCm: number; x: number; y: number; label: string }
export interface MeasurementPoint extends Point { ageYears: number; heightCm: number }

export interface PredictionMarker {
  ageYears: number;
  x: number;
  yLow: number;
  yPoint: number;
  yHigh: number;
  /** The low-high bar. */
  barPath: string;
  point: Point;
  labels: { low: string; point: string; high: string; range: string };
}

export interface GrowthChart {
  width: number;
  height: number;
  plot: Rect;
  xDomain: [number, number];
  yDomainCm: [number, number];
  /** Age -> x and height in cm -> y, unrounded, for anything a renderer adds itself (a touch cursor, say). */
  xScale: LinearScale;
  yScale: LinearScale;
  bands: PercentileBand[];
  curves: PercentileCurve[];
  /** Along the bottom edge of the plot. */
  xTicks: XTick[];
  /** Along the left edge of the plot. */
  yTicks: YTick[];
  /** Measurements inside the ages shown, in age order. */
  points: MeasurementPoint[];
  /** Line through the points; null with fewer than two. */
  measurementPath: string | null;
  prediction: PredictionMarker | null;
}

const ORDINAL: Record<Percentile, string> = { 3: '3rd', 10: '10th', 25: '25th', 50: '50th', 75: '75th', 90: '90th', 97: '97th' };

/**
 * The geometry of a CDC stature-for-age chart with someone's measurements on it, as plain data: every
 * renderer (Skia, SVG, PDF) draws the same numbers. Ages are clamped to 2-20, where the CDC curves exist;
 * with a prediction the age axis runs on to 20 so the marker lies inside the plot. The height axis always
 * holds the curves, the measurements shown and the prediction. All pixel values are rounded to 2 decimals.
 */
export function buildGrowthChart(input: GrowthChartInput): GrowthChart {
  const { sex, width, height, unit, prediction } = input;
  const pad: Padding = typeof input.padding === 'number'
    ? { top: input.padding, right: input.padding, bottom: input.padding, left: input.padding }
    : input.padding;
  const plot: Rect = { x: pad.left, y: pad.top, width: width - pad.left - pad.right, height: height - pad.top - pad.bottom };
  if (![plot.x, plot.y, plot.width, plot.height].every(Number.isFinite) || plot.width <= 0 || plot.height <= 0) {
    throw new RangeError(`No room for a plot: ${width} x ${height} with that padding`);
  }

  const ageFrom = clamp(input.ageFromYears, LMS_MIN_AGE_YEARS, LMS_MAX_AGE_YEARS);
  const ageTo = prediction ? PUBLISHED.adultAgeYears : clamp(input.ageToYears, LMS_MIN_AGE_YEARS, LMS_MAX_AGE_YEARS);
  if (!(ageFrom < ageTo)) throw new RangeError(`No ages to show: ${input.ageFromYears} to ${input.ageToYears}`);

  for (const m of input.measurements) {
    if (!Number.isFinite(m.ageYears) || !Number.isFinite(m.heightCm)) throw new RangeError('A measurement is not a number');
  }
  if (prediction && ![prediction.lowCm, prediction.pointCm, prediction.highCm].every(Number.isFinite)) {
    throw new RangeError('The prediction is not a number');
  }
  const shown = input.measurements
    .filter((m) => m.ageYears >= ageFrom && m.ageYears <= ageTo)
    .sort((a, b) => a.ageYears - b.ageYears);

  // Sample ages: every step from the start, and the end itself when it is off the grid.
  const ages: number[] = [];
  const steps = Math.floor((ageTo - ageFrom) / ASSUMED.sampleStepYears + 1e-9);
  for (let i = 0; i <= steps; i++) ages.push(ageFrom + i * ASSUMED.sampleStepYears);
  if (ageTo - (ages[ages.length - 1] as number) > 1e-9) ages.push(ageTo);

  const heights = PERCENTILES.map((p) => ages.map((age) => heightAtZ(sex, age, PUBLISHED.percentileZ[p])));

  const extent = [...heights.flat(), ...shown.map((m) => m.heightCm), ...(prediction ? [prediction.lowCm, prediction.pointCm, prediction.highCm] : [])];
  const lowest = Math.min(...extent);
  const highest = Math.max(...extent);

  let yDomainCm: [number, number];
  let yTickValuesCm: number[];
  if (unit === 'cm') {
    yDomainCm = niceDomain(lowest, highest, ASSUMED.yTickTarget);
    yTickValuesCm = ticksAtStep(yDomainCm[0], yDomainCm[1], niceStep(highest - lowest, ASSUMED.yTickTarget));
  } else {
    const step = inchStep((highest - lowest) / CM_PER_IN, ASSUMED.yTickTarget);
    const [lowIn, highIn] = widenToStep(lowest / CM_PER_IN, highest / CM_PER_IN, step);
    yDomainCm = [lowIn * CM_PER_IN, highIn * CM_PER_IN];
    yTickValuesCm = ticksAtStep(lowIn, highIn, step).map((inches) => inches * CM_PER_IN);
  }

  const xScale = linearScale([ageFrom, ageTo], [plot.x, plot.x + plot.width]);
  const yScale = linearScale(yDomainCm, [plot.y + plot.height, plot.y]);
  const px = (age: number, cm: number): Point => ({ x: round2(xScale.map(age)), y: round2(yScale.map(cm)) });

  const curvePoints = heights.map((row) => row.map((cm, i) => px(ages[i] as number, cm)));
  const curves: PercentileCurve[] = PERCENTILES.map((percentile, k) => {
    const pts = curvePoints[k] as Point[];
    const end = pts[pts.length - 1] as Point;
    return {
      percentile,
      z: PUBLISHED.percentileZ[percentile],
      path: linePath(pts),
      label: { x: round2(plot.x + plot.width + ASSUMED.curveLabelGapPx), y: end.y, text: ORDINAL[percentile] },
    };
  });
  const bands: PercentileBand[] = [];
  for (let k = 0; k + 1 < PERCENTILES.length; k++) {
    bands.push({
      fromPercentile: PERCENTILES[k] as Percentile,
      toPercentile: PERCENTILES[k + 1] as Percentile,
      path: areaPath(curvePoints[k + 1] as Point[], curvePoints[k] as Point[]),
    });
  }

  // Whole years unless less than two years are shown.
  const ageSpan = ageTo - ageFrom;
  const xStep = Math.max(niceStep(ageSpan, ASSUMED.xTickTarget), ageSpan >= 2 ? 1 : 0);
  const xTicks: XTick[] = ticksAtStep(ageFrom, ageTo, xStep).map((value) => ({
    value, x: round2(xScale.map(value)), y: round2(plot.y + plot.height), label: String(value),
  }));
  const yTicks: YTick[] = yTickValuesCm.map((valueCm) => ({
    valueCm, x: round2(plot.x), y: round2(yScale.map(valueCm)),
    label: unit === 'cm' ? String(Math.round(valueCm)) : formatHeight(valueCm, 'in'),
  }));

  const points: MeasurementPoint[] = shown.map((m) => ({ ...px(m.ageYears, m.heightCm), ageYears: m.ageYears, heightCm: m.heightCm }));

  let marker: PredictionMarker | null = null;
  if (prediction) {
    const [lowCm, highCm] = prediction.lowCm <= prediction.highCm ? [prediction.lowCm, prediction.highCm] : [prediction.highCm, prediction.lowCm];
    const x = round2(xScale.map(PUBLISHED.adultAgeYears));
    const yLow = round2(yScale.map(lowCm));
    const yPoint = round2(yScale.map(prediction.pointCm));
    const yHigh = round2(yScale.map(highCm));
    marker = {
      ageYears: PUBLISHED.adultAgeYears,
      x, yLow, yPoint, yHigh,
      barPath: linePath([{ x, y: yLow }, { x, y: yHigh }]),
      point: { x, y: yPoint },
      labels: {
        low: formatHeight(lowCm, unit),
        point: formatHeight(prediction.pointCm, unit),
        high: formatHeight(highCm, unit),
        range: formatRange(lowCm, highCm, unit),
      },
    };
  }

  return {
    width, height, plot,
    xDomain: [ageFrom, ageTo],
    yDomainCm,
    xScale, yScale,
    bands, curves, xTicks, yTicks,
    points,
    measurementPath: points.length >= 2 ? linePath(points) : null,
    prediction: marker,
  };
}

/** The allowed inch step nearest (as a ratio) to an even split of the span. */
function inchStep(spanInches: number, targetCount: number): number {
  const raw = spanInches / targetCount;
  let best: number = ASSUMED.inchTickSteps[0];
  for (const step of ASSUMED.inchTickSteps) {
    if (Math.abs(Math.log(step / raw)) < Math.abs(Math.log(best / raw))) best = step;
  }
  return best;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) throw new RangeError(`Not an age: ${value}`);
  return Math.min(Math.max(value, min), max);
}
