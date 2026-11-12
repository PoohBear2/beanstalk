const CM_PER_IN = 2.54;
const LB_PER_KG = 2.2046226218;

export function cmFromFtIn(ft: number, inches: number): number { return (ft * 12 + inches) * CM_PER_IN; }
/** Feet and whole inches, never 5 ft 12. */
export function ftInFromCm(cm: number): { ft: number; inches: number } {
  const total = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(total / 12), inches: total % 12 };
}
export function kgFromLb(lb: number): number { return lb / LB_PER_KG; }
export function lbFromKg(kg: number): number { return kg * LB_PER_KG; }

export function formatHeight(cm: number, unit: 'cm' | 'in'): string {
  if (unit === 'cm') return `${Math.round(cm)} cm`;
  const { ft, inches } = ftInFromCm(cm);
  return `${ft}′${inches}″`;
}
export function formatRange(lowCm: number, highCm: number, unit: 'cm' | 'in'): string {
  return unit === 'cm' ? `${Math.round(lowCm)}–${Math.round(highCm)} cm` : `${formatHeight(lowCm, 'in')} – ${formatHeight(highCm, 'in')}`;
}
export function ordinal(n: number): string {
  const r = Math.round(n);
  const s = r % 100 >= 11 && r % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][r % 10] ?? 'th');
  return `${r}${s}`;
}
/** Percentile as people say it: 1st to 99th, never 0th or 100th. */
export function formatPercentile(p: number): string { return ordinal(Math.min(99, Math.max(1, p))); }
