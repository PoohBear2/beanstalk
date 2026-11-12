export type Sex = 'male' | 'female';

/** The five nutrients the app follows for growth. Units are in the key. */
export type NutrientKey = 'protein_g' | 'calcium_mg' | 'vitd_ug' | 'iron_mg' | 'zinc_mg';
export const NUTRIENT_KEYS: readonly NutrientKey[] = ['protein_g', 'calcium_mg', 'vitd_ug', 'iron_mg', 'zinc_mg'];

/** Amounts per 100 g of food. A missing or null value is counted as 0. */
export type Per100g = Partial<Record<NutrientKey, number | null>>;
export type NutrientAmounts = Record<NutrientKey, number>;

export type AgeBand = '4-8' | '9-13' | '14-18' | '19-30' | '31-50';

export type FoodGroup = 'fruit' | 'vegetables' | 'grains' | 'protein' | 'dairy';
export const FOOD_GROUPS: readonly FoodGroup[] = ['fruit', 'vegetables', 'grains', 'protein', 'dairy'];
/** Cups for fruit, vegetables and dairy; ounce-equivalents for grains and protein foods. */
export type FoodGroupAmounts = Record<FoodGroup, number>;

/** A food's main food group and how many cup- or ounce-equivalents 100 g of it gives. */
export interface FoodGroupContribution {
  group: FoodGroup;
  eqPer100g: number;
}

export interface LoggedItem {
  grams: number;
  per100g: Per100g;
  foodGroup?: FoodGroupContribution | null;
}

export interface LoggedDay {
  /** Calendar date, 'YYYY-MM-DD'. */
  date: string;
  items: LoggedItem[];
  /** False when the person says the day was not how they usually eat (ill, travelling, a feast). */
  usualDay: boolean;
}

/** Never 'good' or 'bad', and never about one day. */
export type Rating = 'on_track' | 'could_use_more' | 'not_enough_data';
