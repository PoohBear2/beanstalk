import type { Unit } from '../config';

export const CM_PER_IN = 2.54;
export const UNIT_KEY = 'beanstalk.unit';

export function ftInToCm(ft: number, inch: number): number {
  return (ft * 12 + inch) * CM_PER_IN;
}

/** Feet and inches, inches to one decimal, never "5 ft 12 in". */
export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const tenths = Math.round((cm / CM_PER_IN) * 10);
  return { ft: Math.floor(tenths / 120), inch: (tenths % 120) / 10 };
}

const trim = (n: number, digits = 1): string => n.toFixed(digits).replace(/\.0+$/, '');

export function formatCm(cm: number): string {
  return `${cm.toFixed(1)} cm`;
}

export function formatFtIn(cm: number): string {
  const { ft, inch } = cmToFtIn(cm);
  return `${ft} ft ${trim(inch)} in`;
}

/** A height in the chosen unit first, the other in brackets. */
export function formatHeight(cm: number, unit: Unit): string {
  return unit === 'cm' ? `${formatCm(cm)} (${formatFtIn(cm)})` : `${formatFtIn(cm)} (${formatCm(cm)})`;
}

/** A difference or amount of growth: cm and inches, never feet. */
export function formatLength(cm: number, unit: Unit): string {
  const c = `${trim(cm)} cm`;
  const i = `${trim(cm / CM_PER_IN)} in`;
  return unit === 'cm' ? `${c} (${i})` : `${i} (${c})`;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Saved unit. Storage can be missing or blocked, so every access is guarded. */
export function loadUnit(store?: Store): Unit {
  try {
    const s = store ?? globalThis.localStorage;
    return s.getItem(UNIT_KEY) === 'ftin' ? 'ftin' : 'cm';
  } catch {
    return 'cm';
  }
}

export function saveUnit(unit: Unit, store?: Store): void {
  try {
    (store ?? globalThis.localStorage).setItem(UNIT_KEY, unit);
  } catch {
    /* private mode or blocked storage: the choice lasts for this page only */
  }
}
