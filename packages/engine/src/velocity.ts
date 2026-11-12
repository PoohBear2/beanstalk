export interface Measurement { ageYears: number; heightCm: number }

/** Shortest gap over which a growth rate means anything (AAFP 2015: at least 3-6 months, preferably 6-12). */
export const MIN_VELOCITY_INTERVAL_YEARS = 0.5;

/**
 * Growth rate in cm/year from the latest measurement back to the one closest to a year earlier,
 * never over less than six months. Null when there is no such pair.
 */
export function heightVelocity(measurements: readonly Measurement[]): { cmPerYear: number; intervalYears: number } | null {
  const sorted = [...measurements].sort((a, b) => a.ageYears - b.ageYears);
  const latest = sorted[sorted.length - 1];
  if (!latest) return null;
  let best: Measurement | undefined;
  for (const m of sorted) {
    const gap = latest.ageYears - m.ageYears;
    if (gap < MIN_VELOCITY_INTERVAL_YEARS) continue;
    if (!best || Math.abs(gap - 1) < Math.abs(latest.ageYears - best.ageYears - 1)) best = m;
  }
  if (!best) return null;
  const intervalYears = latest.ageYears - best.ageYears;
  return { cmPerYear: (latest.heightCm - best.heightCm) / intervalYears, intervalYears };
}
