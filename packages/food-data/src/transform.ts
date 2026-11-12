import { PUBLISHED } from './assumptions.ts';
import { foodGroupForWweia, type FoodGroup } from './wweiaGroups.ts';

/** The parts of a FoodData Central "Survey (FNDDS)" record this build reads. Everything is optional: the file is untrusted input. */
export interface FdcSurveyFood {
  fdcId?: number;
  description?: string;
  foodCode?: string | number;
  foodNutrients?: { nutrient?: { id?: number; number?: string }; amount?: number | null }[];
  foodPortions?: { portionDescription?: string; gramWeight?: number | null; sequenceNumber?: number }[];
  foodAttributes?: { name?: string; value?: string; rank?: number; foodAttributeType?: { id?: number } }[];
  wweiaFoodCategory?: { wweiaFoodCategoryDescription?: string; wweiaFoodCategoryCode?: number };
}

export type NutrientColumn = keyof typeof PUBLISHED.nutrientIds;
export const NUTRIENT_COLUMNS = Object.keys(PUBLISHED.nutrientIds) as NutrientColumn[];

export interface PortionRow {
  seq: number;
  description: string;
  grams: number;
  /** 1 for FNDDS's "Quantity not specified": the amount assumed when a person gives none. */
  is_default: 0 | 1;
}

export type FoodRow = {
  fdc_id: number;
  food_code: string | null;
  description: string;
  /** Other names for the food, "; "-joined. Searched together with the description. */
  alt_names: string | null;
  /** WWEIA food category description. */
  category: string | null;
  wweia_code: number | null;
  /** Approximate MyPlate group from the WWEIA category; null for mixed dishes and foods outside the groups. */
  food_group: FoodGroup | null;
  group_eq_per_100g: number | null;
  portions: PortionRow[];
} & Record<NutrientColumn, number | null>;

const DEFAULT_PORTION = /^quantity not specified$/i;
/** WWEIA category numbers have four digits; the 2024 file puts an attribute id in wweiaFoodCategoryCode instead. */
const MAX_WWEIA_CODE = 9999;

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

function wweiaCode(food: FdcSurveyFood): number | null {
  const attr = food.foodAttributes?.find((a) => a.name === 'WWEIA Category number')?.value;
  const fromAttr = attr === undefined ? Number.NaN : Number(attr);
  if (Number.isInteger(fromAttr) && fromAttr > 0 && fromAttr <= MAX_WWEIA_CODE) return fromAttr;
  const direct = food.wweiaFoodCategory?.wweiaFoodCategoryCode;
  return finite(direct) && Number.isInteger(direct) && direct > 0 && direct <= MAX_WWEIA_CODE ? direct : null;
}

function nutrients(food: FdcSurveyFood): Record<NutrientColumn, number | null> {
  const out = {} as Record<NutrientColumn, number | null>;
  for (const col of NUTRIENT_COLUMNS) {
    const { id, number } = PUBLISHED.nutrientIds[col];
    const list = food.foodNutrients ?? [];
    const hit = list.find((n) => n.nutrient?.id === id) ?? list.find((n) => n.nutrient?.id === undefined && n.nutrient?.number === number);
    out[col] = hit && finite(hit.amount) && hit.amount >= 0 ? hit.amount : null;
  }
  return out;
}

function portions(food: FdcSurveyFood): PortionRow[] {
  const rows: PortionRow[] = [];
  (food.foodPortions ?? []).forEach((p, i) => {
    const description = text(p.portionDescription);
    if (description === null || !finite(p.gramWeight) || p.gramWeight <= 0) return;
    rows.push({
      seq: finite(p.sequenceNumber) ? p.sequenceNumber : i + 1,
      description,
      grams: p.gramWeight,
      is_default: DEFAULT_PORTION.test(description) ? 1 : 0,
    });
  });
  return rows.sort((a, b) => a.seq - b.seq || (a.description < b.description ? -1 : a.description > b.description ? 1 : 0));
}

function altNames(food: FdcSurveyFood): string | null {
  const names = (food.foodAttributes ?? [])
    .filter((a) => a.foodAttributeType?.id === PUBLISHED.additionalDescriptionTypeId && text(a.value) !== null)
    .sort((a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER) || (a.value! < b.value! ? -1 : 1))
    .map((a) => a.value!.trim());
  return names.length > 0 ? names.join('; ') : null;
}

/** One FNDDS record -> one food row with its portions. The record must have an fdcId and a description. */
export function transformFood(food: FdcSurveyFood): FoodRow {
  const code = wweiaCode(food);
  const group = foodGroupForWweia(code);
  return {
    fdc_id: food.fdcId as number,
    food_code: food.foodCode === undefined || food.foodCode === null ? null : String(food.foodCode),
    description: (food.description as string).trim(),
    alt_names: altNames(food),
    category: text(food.wweiaFoodCategory?.wweiaFoodCategoryDescription),
    wweia_code: code,
    food_group: group?.group ?? null,
    group_eq_per_100g: group?.eqPer100g ?? null,
    ...nutrients(food),
    portions: portions(food),
  };
}

/** All usable records, in fdc id order, one per fdc id. */
export function transformFoods(foods: readonly FdcSurveyFood[]): FoodRow[] {
  const seen = new Set<number>();
  const rows: FoodRow[] = [];
  for (const f of foods) {
    if (!finite(f?.fdcId) || !Number.isInteger(f.fdcId) || text(f.description) === null || seen.has(f.fdcId)) continue;
    seen.add(f.fdcId);
    rows.push(transformFood(f));
  }
  return rows.sort((a, b) => a.fdc_id - b.fdc_id);
}

/**
 * The FTS5 MATCH string for what a person typed: every word must be present, as a prefix.
 * Words are quoted, so nothing typed can act as an FTS operator. Null when there are no words.
 */
export function ftsQuery(typed: string): string | null {
  const words = typed.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w !== '');
  return words.length > 0 ? words.map((w) => `"${w}"*`).join(' ') : null;
}
