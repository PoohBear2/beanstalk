import type { HandCueKey } from '@beanstalk/nutrition';
import type { FoodPortion } from './types';

/** FNDDS's name for the amount assumed when a person gives none. */
const DEFAULT_NAME = /^quantity not specified$/i;
/** Amounts that are not something a person eats ("Guideline amount per slice of bread"), or that name a product by its energy content. */
const NOT_SHOWN = /^guideline amount|calorie|\bkcal\b|surface inch|cubic inch|linear inch/i; // safety-scan: filter, never shown

export const MIN_QUANTITY = 0.5;
export const MAX_QUANTITY = 20;
export const QUANTITY_STEP = 0.5;
export const MAX_GRAMS = 3000;

/** The portions offered in the sheet, the usual amount first. */
export function shownPortions(portions: readonly FoodPortion[]): FoodPortion[] {
  const kept = portions.filter((p) => p.grams > 0 && !NOT_SHOWN.test(p.description));
  return [...kept.filter((p) => p.isDefault), ...kept.filter((p) => !p.isDefault)];
}

export function portionName(p: Pick<FoodPortion, 'description'>): string {
  return DEFAULT_NAME.test(p.description) ? 'Usual amount' : p.description;
}

/** Index of the portion preselected in `shownPortions` output: the default, else the first. */
export function defaultPortionIndex(portions: readonly FoodPortion[]): number {
  const i = portions.findIndex((p) => p.isDefault);
  return i === -1 ? 0 : i;
}

export function stepQuantity(q: number, direction: 1 | -1): number {
  const next = Math.round((q + direction * QUANTITY_STEP) / QUANTITY_STEP) * QUANTITY_STEP;
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, next));
}

/** 0.5 -> "½", 1.5 -> "1½", 2 -> "2", 0.33 -> "0.3". */
export function formatQuantity(q: number): string {
  const whole = Math.floor(q);
  const part = q - whole;
  if (Math.abs(part - 0.5) < 1e-9) return whole === 0 ? '½' : `${whole}½`;
  return Number.isInteger(q) ? String(q) : q.toFixed(1);
}

export function formatGrams(g: number): string {
  return `${g >= 10 ? Math.round(g) : Math.round(g * 10) / 10} g`;
}

/** Grams typed by the person, or null when the field is empty or not a usable number. */
export function parseGrams(text: string): number | null {
  if (text.trim() === '') return null;
  const g = Number(text.replace(',', '.'));
  return Number.isFinite(g) && g > 0 && g <= MAX_GRAMS ? g : null;
}

/** The words kept with a log entry: "2 × 1 egg", "1 cup", "150 g". */
export function amountText(quantity: number, portion: Pick<FoodPortion, 'description'> | null, grams: number | null): string {
  if (grams !== null || portion === null) return formatGrams(grams ?? 0);
  const name = portionName(portion);
  return quantity === 1 ? name : `${formatQuantity(quantity)} × ${name}`;
}

/** WWEIA category ranges for the hand cue. Fats and oils: thumb tip. Spreads, dressings, sauces: thumb. Nuts and seeds: cupped hand. */
const THUMB_TIP: readonly [number, number][] = [[8002, 8012]];
const THUMB: readonly [number, number][] = [[8402, 8412], [8802, 8806]];
const CUPPED: readonly [number, number][] = [[2804, 2804], [5002, 5008]];
const PALM: readonly [number, number][] = [[2002, 2404], [2602, 2608]];
const within = (code: number, ranges: readonly [number, number][]) => ranges.some(([lo, hi]) => code >= lo && code <= hi);

/** Which hand cue fits a food. A fist (about a cup) when nothing more exact applies. */
export function handCueKey(food: { wweiaCode: number | null }): HandCueKey {
  const code = food.wweiaCode;
  if (code === null) return 'fist';
  if (within(code, THUMB_TIP)) return 'thumb_tip';
  if (within(code, THUMB)) return 'thumb';
  if (within(code, CUPPED)) return 'cupped_hand';
  if (within(code, PALM)) return 'palm';
  return 'fist';
}

/** What the amount picker holds: a portion and how many of it, or grams typed in (which win). */
export interface AmountValue { index: number; quantity: number; gramsText: string }

/** The portion, quantity and words to save for the picker's state. Null while the typed grams are not usable or there is no portion. */
export function resolveAmount(portions: readonly FoodPortion[], v: AmountValue): { portion: { description: string; grams: number }; quantity: number; amount: string } | null {
  if (v.gramsText.trim() !== '') {
    const g = parseGrams(v.gramsText);
    return g === null ? null : { portion: { description: formatGrams(g), grams: g }, quantity: 1, amount: formatGrams(g) };
  }
  const p = portions[v.index];
  if (!p || !(v.quantity > 0)) return null;
  return { portion: { description: p.description, grams: p.grams }, quantity: v.quantity, amount: amountText(v.quantity, p, null) };
}
