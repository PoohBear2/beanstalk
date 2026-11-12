import { ASSUMED, PUBLISHED } from './assumptions.ts';

export type FoodGroup = 'fruit' | 'vegetables' | 'grains' | 'protein' | 'dairy';

/** Grams of the food that make 1 cup-eq (fruit, vegetables, dairy) or 1 oz-eq (grains, protein). */
interface Rule {
  from: number;
  to: number;
  group: FoodGroup;
  gramsPerEq: number;
}

const oz = PUBLISHED.gramsPerOunce;
const cup = ASSUMED.gramsPerCup;

/**
 * WWEIA food category number (FNDDS 2021-2023) -> MyPlate food group. APPROXIMATE: one group and
 * one weight per category. Categories not listed (mixed dishes, sandwiches, pizza, soups, snacks
 * made mostly of fat or sugar, sweets, drinks other than milk and juice, fats, condiments, baby
 * foods) get no group.
 */
export const WWEIA_FOOD_GROUPS: readonly Rule[] = [
  { from: 1002, to: 1208, group: 'dairy', gramsPerEq: cup.milk }, // milk, flavored milk
  { from: 1602, to: 1602, group: 'dairy', gramsPerEq: PUBLISHED.naturalCheeseOzPerCupEq * oz }, // cheese
  { from: 1604, to: 1604, group: 'dairy', gramsPerEq: cup.cottageCheesePerCupEq },
  { from: 1820, to: 1822, group: 'dairy', gramsPerEq: cup.yogurt },
  { from: 1902, to: 1902, group: 'dairy', gramsPerEq: cup.milk }, // plant-based milk; only fortified soy counts in the Guidelines
  { from: 2002, to: 2404, group: 'protein', gramsPerEq: oz }, // meat, poultry, seafood
  { from: 2502, to: 2502, group: 'protein', gramsPerEq: ASSUMED.gramsPerEgg },
  { from: 2602, to: 2608, group: 'protein', gramsPerEq: oz }, // cured meats, bacon, sausages
  { from: 2802, to: 2802, group: 'protein', gramsPerEq: cup.cookedBeansQuarterCup },
  { from: 2804, to: 2804, group: 'protein', gramsPerEq: PUBLISHED.nutsOzPerOzEq * oz },
  { from: 2806, to: 2806, group: 'protein', gramsPerEq: cup.tofuQuarterCup },
  { from: 4002, to: 4004, group: 'grains', gramsPerEq: cup.cookedGrainHalfCup }, // rice, pasta
  { from: 4202, to: 4404, group: 'grains', gramsPerEq: oz }, // breads, rolls, tortillas, quick breads, pancakes
  { from: 4602, to: 4604, group: 'grains', gramsPerEq: oz }, // ready-to-eat cereal
  { from: 4802, to: 4804, group: 'grains', gramsPerEq: cup.cookedCerealHalfCup }, // oatmeal, grits
  { from: 5004, to: 5008, group: 'grains', gramsPerEq: oz }, // tortilla chips, popcorn, pretzels
  { from: 5202, to: 5204, group: 'grains', gramsPerEq: oz }, // crackers
  { from: 6002, to: 6014, group: 'fruit', gramsPerEq: cup.fruit },
  { from: 6016, to: 6016, group: 'fruit', gramsPerEq: cup.driedFruitHalfCup },
  { from: 6018, to: 6024, group: 'fruit', gramsPerEq: cup.fruit },
  { from: 6402, to: 6409, group: 'vegetables', gramsPerEq: cup.vegetables },
  { from: 6410, to: 6410, group: 'vegetables', gramsPerEq: cup.leafyTwoCups }, // lettuce and lettuce salads
  { from: 6411, to: 6489, group: 'vegetables', gramsPerEq: cup.vegetables },
  { from: 6802, to: 6806, group: 'vegetables', gramsPerEq: cup.potatoes },
  { from: 7002, to: 7006, group: 'fruit', gramsPerEq: cup.juice },
  { from: 7008, to: 7008, group: 'vegetables', gramsPerEq: cup.juice },
];

export interface FoodGroupContribution {
  group: FoodGroup;
  /** Cup- or ounce-equivalents in 100 g of the food. */
  eqPer100g: number;
}

export function foodGroupForWweia(code: number | null | undefined): FoodGroupContribution | null {
  if (typeof code !== 'number') return null;
  const rule = WWEIA_FOOD_GROUPS.find((r) => code >= r.from && code <= r.to);
  return rule ? { group: rule.group, eqPer100g: 100 / rule.gramsPerEq } : null;
}
