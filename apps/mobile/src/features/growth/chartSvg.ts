import { buildGrowthChart, type GrowthChart } from '@beanstalk/chart-geometry';
import type { Sex } from '@beanstalk/engine';

export interface ChartColors { band: string; curve: string; median: string; ink: string; soft: string; point: string; predict: string }

export function chartFor(sex: Sex, points: readonly { ageYears: number; heightCm: number }[], unit: 'cm' | 'in', width: number, height: number, prediction?: { lowCm: number; pointCm: number; highCm: number }): GrowthChart {
  const ages = points.map((p) => p.ageYears);
  const youngest = ages.length ? Math.min(...ages) : 8;
  // Show from a little before the first measurement; the package extends the axis to 20 when a prediction is drawn.
  const from = Math.max(2, Math.floor(youngest - 2));
  const to = prediction ? 20 : Math.min(20, Math.max(from + 6, Math.ceil((ages.length ? Math.max(...ages) : 12) + 3)));
  return buildGrowthChart({ sex, ageFromYears: from, ageToYears: to, width, height, padding: { top: 12, right: 34, bottom: 26, left: 40 }, measurements: points, prediction, unit });
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The chart as a standalone SVG string, for the PDF. The app draws the same geometry with react-native-svg. */
export function chartSvg(chart: GrowthChart, c: ChartColors): string {
  const parts: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${chart.width} ${chart.height}" width="${chart.width}" height="${chart.height}">`];
  chart.bands.forEach((b, i) => parts.push(`<path d="${b.path}" fill="${c.band}" fill-opacity="${0.18 + 0.12 * Math.min(i, chart.bands.length - 1 - i)}"/>`));
  for (const k of chart.curves) {
    parts.push(`<path d="${k.path}" fill="none" stroke="${k.percentile === 50 ? c.median : c.curve}" stroke-width="${k.percentile === 50 ? 1.6 : 0.8}"/>`);
    parts.push(`<text x="${k.label.x}" y="${k.label.y + 3}" font-size="9" fill="${c.soft}">${esc(k.label.text)}</text>`);
  }
  for (const t of chart.xTicks) parts.push(`<text x="${t.x}" y="${t.y + 16}" font-size="10" text-anchor="middle" fill="${c.soft}">${esc(t.label)}</text>`);
  for (const t of chart.yTicks) parts.push(`<text x="${t.x - 6}" y="${t.y + 3}" font-size="10" text-anchor="end" fill="${c.soft}">${esc(t.label)}</text>`);
  if (chart.measurementPath) parts.push(`<path d="${chart.measurementPath}" fill="none" stroke="${c.point}" stroke-width="2"/>`);
  for (const p of chart.points) parts.push(`<circle cx="${p.x}" cy="${p.y}" r="4" fill="${c.point}"/>`);
  if (chart.prediction) {
    parts.push(`<path d="${chart.prediction.barPath}" fill="none" stroke="${c.predict}" stroke-width="5" stroke-linecap="round"/>`);
    parts.push(`<circle cx="${chart.prediction.point.x}" cy="${chart.prediction.point.y}" r="5" fill="${c.ink}"/>`);
  }
  parts.push('</svg>');
  return parts.join('');
}
