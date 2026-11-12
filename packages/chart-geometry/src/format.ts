import { CM_PER_IN } from '@beanstalk/engine';
import { PUBLISHED } from './assumptions';
import type { HeightUnit } from './types';

const PRIME = '′';
const DOUBLE_PRIME = '″';
const EN_DASH = '–';

/**
 * Feet and whole inches. The total is rounded to the nearest inch before it is split, so 5 ft 11.5 in
 * becomes 6 ft 0 in and 12 inches can never appear.
 */
export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  // Six decimals first: 181.61 cm is 71.5 in exactly and must not land on 71.49999999999999.
  const totalInches = Math.round(Number((requireHeight(cm) / CM_PER_IN).toFixed(6)));
  return { feet: Math.floor(totalInches / PUBLISHED.inchesPerFoot), inches: totalInches % PUBLISHED.inchesPerFoot };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return (feet * PUBLISHED.inchesPerFoot + inches) * CM_PER_IN;
}

/** "178 cm", or 5′10″ with a prime and a double prime. */
export function formatHeight(cm: number, unit: HeightUnit): string {
  if (unit === 'cm') return `${Math.round(requireHeight(cm))} cm`;
  const { feet, inches } = cmToFeetInches(cm);
  return `${feet}${PRIME}${inches}${DOUBLE_PRIME}`;
}

/** "172–184 cm" or 5′8″–6′0″; a single height when both ends round to the same value. */
export function formatRange(lowCm: number, highCm: number, unit: HeightUnit): string {
  const [lo, hi] = lowCm <= highCm ? [lowCm, highCm] : [highCm, lowCm];
  const a = formatHeight(lo, unit);
  const b = formatHeight(hi, unit);
  if (a === b) return a;
  return unit === 'cm' ? `${a.slice(0, -' cm'.length)}${EN_DASH}${b}` : `${a}${EN_DASH}${b}`;
}

function requireHeight(cm: number): number {
  if (!Number.isFinite(cm) || cm < 0) throw new RangeError(`Not a height in cm: ${cm}`);
  return cm;
}
