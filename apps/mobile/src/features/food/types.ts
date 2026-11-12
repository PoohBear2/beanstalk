import type { FoodGroup, NutrientKey } from '@beanstalk/nutrition';

/** Amounts kept with each food and each log entry. The first five are the ones the app follows. */
export type StoredKey = NutrientKey | 'energy_kcal' | 'fat_g' | 'carb_g' | 'fiber_g';
export const STORED_KEYS: readonly StoredKey[] = ['protein_g', 'calcium_mg', 'vitd_ug', 'iron_mg', 'zinc_mg', 'energy_kcal', 'fat_g', 'carb_g', 'fiber_g'];

/** Per 100 g. A key that is not there means the source has no value; it is not a zero. */
export type StoredPer100g = Partial<Record<StoredKey, number>>;

export interface Food {
  id: number;
  fdcId: number;
  description: string;
  altNames: string | null;
  category: string | null;
  wweiaCode: number | null;
  foodGroup: FoodGroup | null;
  groupEqPer100g: number | null;
  per100g: StoredPer100g;
}

export interface FoodPortion {
  description: string;
  grams: number;
  isDefault: boolean;
}

/** The slice of a SQLite database the food queries use. expo-sqlite and node:sqlite both fit behind it. */
export interface ReadDb {
  getAllAsync<T>(sql: string, params?: (string | number | null)[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: (string | number | null)[]): Promise<T | null>;
}
