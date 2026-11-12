import { PUBLISHED } from './assumptions';
import { ageBand } from './dri';
import { FOOD_GROUPS, type FoodGroup, type FoodGroupAmounts, type LoggedItem, type Sex } from './types';

/**
 * Daily food-group targets: the Healthy U.S.-Style Dietary Pattern (the pattern behind MyPlate)
 * at the level the Dietary Guidelines assess for each age-sex group.
 * Source: Dietary Guidelines for Americans 2020-2025, Tables A1-2 and A3-2
 * https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf
 * (myplate.gov did not resolve when this was written; its tables give ranges built from the same pattern.)
 * Fruit, vegetables and dairy are in cups; grains and protein foods in ounce-equivalents.
 */
export function foodGroupTargets(sex: Sex, ageYears: number): FoodGroupAmounts | null {
  const band = ageBand(ageYears);
  if (band === null) return null;
  const row = PUBLISHED.pattern[PUBLISHED.patternLevel[sex][band]];
  const dairy = band === '9-13' || band === '14-18' ? PUBLISHED.dairyCupsAges9to18 : row.dairy;
  return { fruit: row.fruit, vegetables: row.vegetables, grains: row.grains, protein: row.protein, dairy };
}

/** What one logged item adds to its food group, in that group's unit. Null when it adds nothing. */
export function itemFoodGroupAmount(item: LoggedItem): { group: FoodGroup; amount: number } | null {
  const fg = item.foodGroup;
  if (!fg) return null;
  const amount = (item.grams * fg.eqPer100g) / 100;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { group: fg.group, amount };
}

export interface GroupProgress {
  /** Cups or ounce-equivalents logged. */
  amount: number;
  target: number;
  /** amount / target, from 0 to 1. */
  fraction: number;
}

/** Progress toward each food group's target from a list of logged items. Numbers only: no rating. */
export function foodGroupProgress(items: readonly LoggedItem[], targets: FoodGroupAmounts): Record<FoodGroup, GroupProgress> {
  const sums: FoodGroupAmounts = { fruit: 0, vegetables: 0, grains: 0, protein: 0, dairy: 0 };
  for (const item of items) {
    const c = itemFoodGroupAmount(item);
    if (c) sums[c.group] += c.amount;
  }
  const out = {} as Record<FoodGroup, GroupProgress>;
  for (const g of FOOD_GROUPS) {
    const target = targets[g];
    out[g] = { amount: sums[g], target, fraction: target > 0 ? Math.min(1, sums[g] / target) : 0 };
  }
  return out;
}
