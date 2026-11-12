import { NUTRIENT_KEYS, type NutrientKey } from '@beanstalk/nutrition';
import type { StoredKey, StoredPer100g } from './types';

/**
 * Open Food Facts product -> the app's per-100 g record. Pure: no network here.
 * API: https://openfoodfacts.github.io/openfoodfacts-server/api/ (v2 product endpoint).
 * Open Food Facts stores every `<nutrient>_100g` in grams per 100 g, whatever unit the pack
 * printed, and energy in its own unit. So minerals are grams -> mg and vitamin D is grams -> µg.
 */
export const OFF_FIELDS = 'product_name,brands,nutriments,serving_size,serving_quantity';

export function offProductUrl(barcode: string): string {
  return `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${OFF_FIELDS}`;
}

const MG_PER_G = 1000;
const UG_PER_G = 1_000_000;
/** OFF nutriment key, factor to the app's unit, and the most 100 g of any food can hold (a larger value is a data error and is dropped). */
const MAP: Readonly<Record<StoredKey, { off: string; factor: number; max: number }>> = {
  protein_g: { off: 'proteins_100g', factor: 1, max: 100 },
  calcium_mg: { off: 'calcium_100g', factor: MG_PER_G, max: 40_000 },
  iron_mg: { off: 'iron_100g', factor: MG_PER_G, max: 1000 },
  zinc_mg: { off: 'zinc_100g', factor: MG_PER_G, max: 1000 },
  vitd_ug: { off: 'vitamin-d_100g', factor: UG_PER_G, max: 10_000 },
  energy_kcal: { off: 'energy-kcal_100g', factor: 1, max: 900 },
  fat_g: { off: 'fat_100g', factor: 1, max: 100 },
  carb_g: { off: 'carbohydrates_100g', factor: 1, max: 100 },
  fiber_g: { off: 'fiber_100g', factor: 1, max: 100 },
};

export interface OffProduct {
  name: string;
  brand: string | null;
  per100g: StoredPer100g;
  /** Grams (or millilitres, counted as grams) in one serving, when the product says. */
  servingGrams: number | null;
  servingText: string | null;
  /** The growth nutrients the product has no value for. */
  missing: NutrientKey[];
  /** True when any growth nutrient is missing: "nutrients incomplete". */
  incomplete: boolean;
}
export type OffResult = { kind: 'found'; product: OffProduct } | { kind: 'not_found' };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
/** A number, or a numeric string. Null for anything else: a missing field stays missing. */
function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.trim().replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function mapOffNutriments(nutriments: unknown): StoredPer100g {
  const out: StoredPer100g = {};
  if (!isRecord(nutriments)) return out;
  for (const key of Object.keys(MAP) as StoredKey[]) {
    const { off, factor, max } = MAP[key];
    const raw = num(nutriments[off]);
    if (raw === null || raw < 0) continue;
    const value = raw * factor;
    if (value <= max) out[key] = value;
  }
  return out;
}

const SERVING = /(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i;
const MAX_SERVING = 2000;

function servingGrams(product: Record<string, unknown>): number | null {
  const q = num(product.serving_quantity);
  if (q !== null && q > 0 && q <= MAX_SERVING) return q;
  const m = SERVING.exec(text(product.serving_size) ?? '');
  const parsed = m ? Number(m[1]!.replace(',', '.')) : null;
  return parsed !== null && parsed > 0 && parsed <= MAX_SERVING ? parsed : null;
}

/** The API's answer as the app reads it. Anything that is not a product with status 1 is "not found". */
export function mapOffResponse(json: unknown): OffResult {
  if (!isRecord(json) || !(json.status === 1 || json.status === '1') || !isRecord(json.product)) return { kind: 'not_found' };
  const p = json.product;
  const per100g = mapOffNutriments(p.nutriments);
  const missing = NUTRIENT_KEYS.filter((k) => per100g[k] === undefined);
  const brand = text(p.brands)?.split(',')[0]?.trim() || null;
  return {
    kind: 'found',
    product: { name: text(p.product_name) ?? brand ?? 'Scanned food', brand, per100g, servingGrams: servingGrams(p), servingText: text(p.serving_size), missing, incomplete: missing.length > 0 },
  };
}

/** EAN-13, UPC-A or EAN-8 digits with a correct check digit, or null. */
export function normaliseBarcode(data: string): string | null {
  const digits = data.trim();
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(digits)) return null;
  // GS1 check digit: from the right, weights 3,1,3,1... over the digits before the last.
  let sum = 0;
  for (let i = digits.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += Number(digits[i]) * w;
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1]) ? digits : null;
}

/** A product that was not found is asked for again after this many days; a found one is kept. */
export const NOT_FOUND_KEEP_DAYS = 7;

/** Whether a cached answer still stands. Days are 'YYYY-MM-DD…' strings. */
export function cacheStands(kind: OffResult['kind'], fetchedAt: string, today: string): boolean {
  if (kind === 'found') return true;
  const age = (Date.parse(`${today.slice(0, 10)}T00:00:00Z`) - Date.parse(`${fetchedAt.slice(0, 10)}T00:00:00Z`)) / 86_400_000;
  return Number.isFinite(age) && age >= 0 && age < NOT_FOUND_KEEP_DAYS;
}
