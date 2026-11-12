/**
 * Product analytics with a hard allowlist: only the events and properties named here can leave the
 * function, and every value is checked. Heights, weights, ages, birth dates, puberty answers, food
 * and names are not in the list, so they cannot be sent by mistake. No sink is attached until an
 * analytics key is configured; until then events go nowhere (the console in development).
 */
export const EVENTS = {
  onboarding_step: ['step', 'index'],
  onboarding_done: ['who'],
  paywall_shown: ['variant'],
  paywall_closed: ['variant'],
  trial_started: ['plan', 'variant'],
  purchase_failed: ['plan'],
  result_viewed: ['method'],
  measurement_added: [],
  checkin_done: ['kind'],
  food_logged: ['source'],
  pdf_shared: [],
  share_card_shared: [],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENTS;
type Value = string | number | boolean;

/** Values a property may take. Anything else is dropped. */
const ALLOWED_VALUES: Record<string, readonly Value[] | 'small_int'> = {
  step: ['welcome', 'who', 'name', 'birth', 'sex', 'height', 'weight', 'mother', 'father', 'puberty', 'period', 'sleep', 'activity', 'percentile'],
  index: 'small_int',
  who: ['self', 'child'],
  variant: ['a', 'b'],
  plan: ['yearly', 'weekly', 'monthly'],
  method: ['khamis-roche', 'percentile-projection', 'mid-parental', 'adult'],
  kind: ['sleep', 'activity', 'routine'],
  source: ['fndds', 'barcode', 'label', 'quick', 'voice', 'photo'],
};

export interface CleanEvent { name: EventName; props: Record<string, Value> }

/** The event as it may be sent, or null when the name is unknown. Unlisted or out-of-range properties are removed. */
export function clean(name: string, props: Record<string, unknown> = {}): CleanEvent | null {
  if (!Object.prototype.hasOwnProperty.call(EVENTS, name)) return null;
  const allowed = EVENTS[name as EventName] as readonly string[];
  const out: Record<string, Value> = {};
  for (const key of allowed) {
    const v = props[key];
    const rule = ALLOWED_VALUES[key];
    if (rule === 'small_int') { if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 30) out[key] = v; }
    else if (rule && (rule as readonly unknown[]).includes(v)) out[key] = v as Value;
  }
  return { name: name as EventName, props: out };
}

type Sink = (e: CleanEvent) => void;
let sink: Sink | null = null;
export function setSink(s: Sink | null): void { sink = s; }

export function track(name: EventName, props?: Record<string, unknown>): void {
  const e = clean(name, props);
  if (e && sink) sink(e);
}
