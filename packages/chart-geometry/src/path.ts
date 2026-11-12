import { round2 } from './scale';
import type { Point } from './types';

/** "Mx y Lx y ...": an SVG path through the points, coordinates at two decimals. Empty for no points. */
export function linePath(points: readonly Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${round2(p.x)} ${round2(p.y)}`).join(' ');
}

/** A closed region: along `upper` left to right, back along `lower` right to left. */
export function areaPath(upper: readonly Point[], lower: readonly Point[]): string {
  if (upper.length === 0 || lower.length === 0) return '';
  return `${linePath([...upper, ...[...lower].reverse()])} Z`;
}
