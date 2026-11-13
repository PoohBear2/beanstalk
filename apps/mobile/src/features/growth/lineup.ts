export interface LineupInput { nowCm: number; lowCm?: number; highCm?: number; pointCm?: number; motherCm?: number; fatherCm?: number }
/** Bars start this share of the shortest height above zero, so real differences of a few cm can be seen. */
export const BASELINE_SHARE = 0.55;
export interface LineupBar { key: 'mother' | 'father' | 'now' | 'adult'; cm: number; /** 0-1 of the tallest bar, measured from the shared baseline. */ height: number; /** For the adult bar: where the 9-in-10 range starts, 0-1 of the tallest bar. */ rangeFrom?: number }

/** Bars for "you next to your family": parents if known, you today, and you as an adult with its range. */
export function lineupBars(i: LineupInput): LineupBar[] {
  const tops = [i.nowCm, i.highCm, i.motherCm, i.fatherCm].filter((v): v is number => typeof v === 'number' && v > 0);
  const max = Math.max(...tops);
  const base = Math.min(...tops, i.lowCm ?? Infinity) * BASELINE_SHARE;
  const share = (cm: number) => (cm - base) / (max - base);
  const bar = (key: LineupBar['key'], cm: number): LineupBar => ({ key, cm, height: share(cm) });
  const out: LineupBar[] = [];
  if (i.motherCm) out.push(bar('mother', i.motherCm));
  if (i.fatherCm) out.push(bar('father', i.fatherCm));
  out.push(bar('now', i.nowCm));
  if (i.highCm && i.lowCm) out.push({ ...bar('adult', i.highCm), cm: i.pointCm ?? (i.lowCm + i.highCm) / 2, rangeFrom: share(i.lowCm) });
  return out;
}

/** Which of 100 same-age children, shortest to tallest, this one is: 1-100. */
export function placeInHundred(percentile: number): number {
  return Math.min(100, Math.max(1, Math.round(percentile)));
}
