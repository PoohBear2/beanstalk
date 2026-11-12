import type { Unit } from '../config';
import { ftInToCm } from './units';

/** A typed number; a comma works as the decimal mark. Null when empty or not a number. */
export function parseNumber(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const s = raw.trim().replace(',', '.');
  if (s === '' || !/^-?\d*\.?\d+$|^-?\d+\.$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: 'empty' | 'invalid' | 'range' };

export interface HeightFields { unit: Unit; cm?: string; ft?: string; inch?: string }

export const CHILD_HEIGHT_CM = { min: 60, max: 230 } as const;
export const ADULT_HEIGHT_CM = { min: 120, max: 230 } as const;

/** Height from a cm box or from feet + inches boxes, in cm. */
export function parseHeight(f: HeightFields, limits: { min: number; max: number } = CHILD_HEIGHT_CM): Parsed<number> {
  let cm: number;
  if (f.unit === 'cm') {
    if (!f.cm || f.cm.trim() === '') return { ok: false, error: 'empty' };
    const n = parseNumber(f.cm);
    if (n === null) return { ok: false, error: 'invalid' };
    cm = n;
  } else {
    const ftEmpty = !f.ft || f.ft.trim() === '';
    const inEmpty = !f.inch || f.inch.trim() === '';
    if (ftEmpty && inEmpty) return { ok: false, error: 'empty' };
    const ft = ftEmpty ? 0 : parseNumber(f.ft);
    const inch = inEmpty ? 0 : parseNumber(f.inch);
    if (ft === null || inch === null || ft < 0 || inch < 0) return { ok: false, error: 'invalid' };
    cm = ftInToCm(ft, inch);
  }
  if (cm < limits.min || cm > limits.max) return { ok: false, error: 'range' };
  return { ok: true, value: cm };
}

/** Age in years from a years box and an optional months box. */
export function parseAge(yearsRaw: string | undefined, monthsRaw: string | undefined, min: number, max: number): Parsed<number> {
  const yEmpty = !yearsRaw || yearsRaw.trim() === '';
  const mEmpty = !monthsRaw || monthsRaw.trim() === '';
  if (yEmpty) return { ok: false, error: 'empty' };
  const y = parseNumber(yearsRaw);
  const m = mEmpty ? 0 : parseNumber(monthsRaw);
  if (y === null || m === null || !Number.isInteger(y) || !Number.isInteger(m) || y < 0 || m < 0 || m > 11) {
    return { ok: false, error: 'invalid' };
  }
  const age = y + m / 12;
  if (age < min || age > max) return { ok: false, error: 'range' };
  return { ok: true, value: age };
}

/** "42nd", "1st", "below the 1st", "above the 99th". */
export function percentileLabel(p: number): string {
  if (p < 1) return 'below the 1st';
  if (p > 99) return 'above the 99th';
  const n = Math.round(p);
  const mod100 = n % 100;
  const suffix = mod100 >= 11 && mod100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${suffix}`;
}
