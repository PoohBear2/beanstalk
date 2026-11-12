export interface LinearScale {
  domain: [number, number];
  range: [number, number];
  map(value: number): number;
  invert(position: number): number;
}

/** A straight-line map from a domain onto a range (either may run backwards). Not clamped. */
export function linearScale(domain: [number, number], range: [number, number]): LinearScale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  if (![d0, d1, r0, r1].every(Number.isFinite) || d0 === d1) throw new RangeError(`Not a scale: [${d0}, ${d1}] -> [${r0}, ${r1}]`);
  const k = (r1 - r0) / (d1 - d0);
  return {
    domain: [d0, d1],
    range: [r0, r1],
    map: (value) => r0 + (value - d0) * k,
    invert: (position) => (k === 0 ? d0 : d0 + (position - r0) / k),
  };
}

/** The step of 1, 2 or 5 times a power of ten that cuts `span` into about `targetCount` parts. */
export function niceStep(span: number, targetCount: number): number {
  const raw = Math.abs(span) / Math.max(1, targetCount);
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / power;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * power;
}

/** Multiples of `step` from min to max inclusive, with no float dust. */
export function ticksAtStep(min: number, max: number, step: number): number[] {
  const [lo, hi] = min <= max ? [min, max] : [max, min];
  const eps = 1e-9;
  const first = Math.ceil(lo / step - eps);
  const last = Math.floor(hi / step + eps);
  const decimals = Math.max(0, 2 - Math.floor(Math.log10(step)));
  const out: number[] = [];
  for (let i = first; i <= last; i++) out.push(clean(Number((i * step).toFixed(Math.min(decimals, 20)))));
  return out;
}

/** Round tick values inside [min, max], about `targetCount` of them, never closer than `minStep`. */
export function niceTicks(min: number, max: number, targetCount = 5, minStep = 0): number[] {
  if (min === max) return [min];
  return ticksAtStep(min, max, Math.max(niceStep(max - min, targetCount), minStep));
}

/** [min, max] widened outwards to whole nice steps. */
export function niceDomain(min: number, max: number, targetCount = 5): [number, number] {
  const step = niceStep(max - min, targetCount);
  return widenToStep(min, max, step);
}

export function widenToStep(min: number, max: number, step: number): [number, number] {
  const eps = 1e-9;
  return [clean(Math.floor(min / step + eps) * step), clean(Math.ceil(max / step - eps) * step)];
}

/** Two decimals, so paths and snapshots are stable across machines; never -0. */
export function round2(n: number): number {
  return clean(Math.round(n * 100) / 100);
}

function clean(n: number): number {
  return n === 0 ? 0 : n;
}
