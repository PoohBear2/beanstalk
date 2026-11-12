import type { FoodLogRow, FoodSource, Meal } from '@beanstalk/db';
import { itemFoodGroupAmount, nutrientsForPortion, NUTRIENT_KEYS, type FoodGroup, type Portion } from '@beanstalk/nutrition';
import { localDay } from '@/state/dates';
import { eatenAtFor } from './mealSlot';
import { STORED_KEYS, type Food, type StoredKey, type StoredPer100g } from './types';

export interface EntryFood {
  description: string;
  per100g: StoredPer100g;
  foodGroup: FoodGroup | null;
  groupEqPer100g: number | null;
}
export type NewFoodLog = Omit<FoodLogRow, 'id'>;

const round = (v: number) => Math.round(v * 1000) / 1000;

/**
 * The row to save for `quantity` of a portion of a food. Amounts are for what was eaten. A nutrient
 * the source has no value for is left out, not stored as 0.
 */
export function buildEntry(a: { food: EntryFood; portion: Portion; quantity: number; amount: string; meal: Meal; source: FoodSource; ref: string | null; now: Date }): NewFoodLog {
  const five = nutrientsForPortion(a.food.per100g, a.portion, a.quantity);
  const grams = Math.max(0, a.portion.grams * a.quantity) || 0;
  const nutrients: Partial<Record<StoredKey, number>> = {};
  for (const k of STORED_KEYS) {
    const per = a.food.per100g[k];
    if (typeof per !== 'number' || !Number.isFinite(per) || per < 0) continue;
    nutrients[k] = round((NUTRIENT_KEYS as readonly string[]).includes(k) ? five[k as keyof typeof five] : (per * grams) / 100);
  }
  const group = a.food.foodGroup && a.food.groupEqPer100g ? itemFoodGroupAmount({ grams, per100g: {}, foodGroup: { group: a.food.foodGroup, eqPer100g: a.food.groupEqPer100g } }) : null;
  return {
    day: localDay(a.now), meal: a.meal, eatenAt: eatenAtFor(a.meal, a.now), source: a.source, ref: a.ref,
    description: a.food.description, portion: a.amount, grams: round(grams),
    nutrients: nutrients as Record<string, number>,
    groups: group ? { [group.group]: round(group.amount) } : {},
  };
}

/** The same food and amount again, now: the "Again?" chip. */
export function repeatEntry(row: FoodLogRow, meal: Meal, now: Date): NewFoodLog {
  return { day: localDay(now), meal, eatenAt: eatenAtFor(meal, now), source: row.source, ref: row.ref, description: row.description, portion: row.portion, grams: row.grams, nutrients: { ...row.nutrients }, groups: { ...row.groups } };
}

/** Per-serving amounts (a nutrition label) as per-100 g. Empty when the serving has no weight. */
export function per100gFromServing(perServing: StoredPer100g, servingGrams: number): StoredPer100g {
  const out: StoredPer100g = {};
  if (!(servingGrams > 0)) return out;
  for (const k of STORED_KEYS) {
    const v = perServing[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = (v * 100) / servingGrams;
  }
  return out;
}

/** The row for a food from the bundled database. `ref` is its FoodData Central id, which stays the same across database builds. */
export function foodEntry(food: Food, amount: { portion: Portion; quantity: number; amount: string }, meal: Meal, now: Date): NewFoodLog {
  return buildEntry({ food, ...amount, meal, source: 'fndds', ref: String(food.fdcId), now });
}

/** The WWEIA category of each logged row, for the meal prompts. Rows that are not database foods have none. */
export function promptItems(rows: readonly Pick<FoodLogRow, 'source' | 'ref'>[], codeByRef: ReadonlyMap<string, number | null>): { wweiaCategory: number | null }[] {
  return rows.map((r) => ({ wweiaCategory: r.source === 'fndds' && r.ref !== null ? codeByRef.get(r.ref) ?? null : null }));
}

/** FoodData Central ids of the database foods among the rows. */
export function fdcRefs(rows: readonly Pick<FoodLogRow, 'source' | 'ref'>[]): number[] {
  return [...new Set(rows.flatMap((r) => (r.source === 'fndds' && r.ref !== null && /^\d+$/.test(r.ref) ? Number(r.ref) : [])))];
}
