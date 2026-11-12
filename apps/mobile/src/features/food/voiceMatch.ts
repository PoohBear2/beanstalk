import { tokenize, type ParsedFood, type Unit } from '@beanstalk/nutrition';
import { MAX_QUANTITY, MIN_QUANTITY } from './portions';
import type { FoodPortion } from './types';

/** How a spoken unit shows up in FNDDS portion descriptions. Checked in order. */
const UNIT_WORDS: Readonly<Record<Exclude<Unit, 'g' | 'ml' | 'oz' | 'serving' | 'plate'>, readonly RegExp[]>> = {
  cup: [/^1 cup\b/],
  glass: [/\bglass\b/, /^1 cup\b/],
  bowl: [/\bbowl\b/, /^1 cup\b/],
  slice: [/^1 (medium or )?regular slice|^1 medium( or regular)? slice/, /^1 slice\b/, /\bslice\b/],
  piece: [/^1 piece\b/, /\bpiece\b/, /^1 (medium|regular)\b/],
  tbsp: [/tablespoon|tbsp/],
  tsp: [/teaspoon|tsp/],
  handful: [/handful/],
  can: [/^1 can\b/, /\bcan\b/],
  bottle: [/^1 bottle\b/, /\bbottle\b/],
  scoop: [/\bscoop\b/],
};
const GRAMS_PER_OZ = 28.35;
const SIZE = '(?:small |medium |large |regular |whole )?';

export interface PortionGuess {
  /** Index into the portions given. */
  index: number;
  quantity: number;
  /** Set when the phrase gave a weight ("200 g of rice"): log this many grams instead of a portion. */
  grams: number | null;
}

const clampQuantity = (q: number) => Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.round(q * 2) / 2));
const find = (portions: readonly FoodPortion[], tests: readonly RegExp[]): number => {
  for (const t of tests) {
    const i = portions.findIndex((p) => t.test(p.description.toLowerCase()));
    if (i !== -1) return i;
  }
  return -1;
};
const singular = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

/**
 * The portion and quantity meant by a parsed phrase, from a food's own portions.
 * A weight is taken as grams. A named unit picks the portion that says it. With no unit, a portion
 * named after the food ("1 egg", "1 banana") is used, else a "1 medium", else the usual amount.
 */
export function guessPortion(parsed: Pick<ParsedFood, 'quantity' | 'unit' | 'food'>, portions: readonly FoodPortion[]): PortionGuess {
  const usual = Math.max(0, portions.findIndex((p) => p.isDefault));
  const q = Number.isFinite(parsed.quantity) && parsed.quantity > 0 ? parsed.quantity : 1;
  const unit = parsed.unit;
  if (unit === 'g' || unit === 'ml') return { index: usual, quantity: 1, grams: Math.round(q) };
  if (unit === 'oz') {
    const i = find(portions, [/^1 oz\b/]);
    return i !== -1 ? { index: i, quantity: clampQuantity(q), grams: null } : { index: usual, quantity: 1, grams: Math.round(q * GRAMS_PER_OZ) };
  }
  if (unit !== undefined && unit !== 'serving' && unit !== 'plate') {
    const i = find(portions, UNIT_WORDS[unit]);
    return { index: i !== -1 ? i : usual, quantity: clampQuantity(q), grams: null };
  }
  if (unit === undefined) {
    const named = tokenize(parsed.food).map(singular).filter((w) => w.length >= 3);
    const own = named.length === 0 ? -1 : find(portions, named.map((w) => new RegExp(`^1 ${SIZE}${w.replace(/[^a-z0-9]/g, '')}\\b`)));
    const each = own !== -1 ? own : parsed.quantity !== 1 ? find(portions, [/^1 medium$/, /^1 regular$/, /^1 whole$/, /^1 piece\b/]) : -1;
    if (each !== -1) return { index: each, quantity: clampQuantity(q), grams: null };
  }
  return { index: usual, quantity: clampQuantity(q), grams: null };
}
