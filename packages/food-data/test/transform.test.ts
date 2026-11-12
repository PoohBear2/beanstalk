import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ftsQuery, transformFood, transformFoods, type FdcSurveyFood } from '../src/transform.ts';
import { foodGroupForWweia } from '../src/wweiaGroups.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/survey-fixture.json', import.meta.url), 'utf8')) as { SurveyFoods: FdcSurveyFood[] };
const byName = (start: string) => transformFood(fixture.SurveyFoods.find((f) => f.description?.startsWith(start))!);

describe('transformFood', () => {
  it('maps nutrient ids to columns, per 100 g', () => {
    const milk = byName('Milk');
    expect(milk).toMatchObject({
      fdc_id: 9000002,
      food_code: '11112110',
      description: 'Milk, reduced fat (2%)',
      category: 'Milk, reduced fat',
      wweia_code: 1004,
      protein_g: 3.36,
      calcium_mg: 126,
      vitd_ug: 1.1,
      iron_mg: 0,
      zinc_mg: 0.43,
      energy_kcal: 50,
      fat_g: 1.9,
      carb_g: 4.9,
      fiber_g: 0,
    });
  });
  it('keeps a true zero as 0 and a missing or null nutrient as null', () => {
    expect(byName('Milk').iron_mg).toBe(0);
    const bread = byName('Bread');
    expect(bread.calcium_mg).toBeNull();
    expect(bread.zinc_mg).toBeNull();
    expect(bread.vitd_ug).toBeNull();
    expect(bread.iron_mg).toBe(3.4);
  });
  it('falls back to the nutrient number when there is no id', () => {
    expect(byName('Bread').protein_g).toBe(9.4);
  });
  it('reads the WWEIA number from the attribute, not from the attribute id in wweiaFoodCategory', () => {
    expect(byName('Egg').wweia_code).toBe(2502);
    expect(byName('Egg').category).toBe('Eggs and omelets');
  });
  it('falls back to wweiaFoodCategoryCode when it is a real category number', () => {
    expect(byName('Bread').wweia_code).toBe(4202);
    expect(byName('Bread').food_code).toBe('51101000');
  });
  it('orders portions by sequence and drops ones with no weight or no words', () => {
    expect(byName('Milk').portions).toEqual([
      { seq: 1, description: '1 cup', grams: 244, is_default: 0 },
      { seq: 2, description: '1 fl oz', grams: 30.5, is_default: 0 },
      { seq: 3, description: 'Quantity not specified', grams: 244, is_default: 1 },
    ]);
    expect(byName('Bread').portions).toEqual([{ seq: 2, description: '1 slice', grams: 28, is_default: 0 }]);
  });
  it('joins the additional descriptions by rank', () => {
    expect(byName('Milk').alt_names).toBe('2% milk; two percent milk');
    expect(byName('Banana').alt_names).toBeNull();
  });
  it('gives an approximate food group from the WWEIA category', () => {
    const milk = byName('Milk');
    expect(milk.food_group).toBe('dairy');
    expect(milk.group_eq_per_100g).toBeCloseTo(100 / 245, 9);
    expect(byName('Banana').food_group).toBe('fruit');
    expect(byName('Egg').food_group).toBe('protein');
    expect(byName('Egg').group_eq_per_100g).toBeCloseTo(2, 9);
    expect(byName('Chicken').food_group).toBe('protein');
    expect(byName('Chicken').group_eq_per_100g).toBeCloseTo(100 / 28.35, 9);
    expect(byName('Bread').food_group).toBe('grains');
  });
  it('gives a mixed dish no food group', () => {
    expect(byName('Pizza').food_group).toBeNull();
    expect(byName('Pizza').group_eq_per_100g).toBeNull();
  });
  it('survives a record with nothing in it', () => {
    expect(byName('Mystery')).toEqual({
      fdc_id: 9000007, food_code: null, description: 'Mystery food, no data', alt_names: null, category: null, wweia_code: null,
      food_group: null, group_eq_per_100g: null,
      protein_g: null, calcium_mg: null, vitd_ug: null, iron_mg: null, zinc_mg: null, energy_kcal: null, fat_g: null, carb_g: null, fiber_g: null,
      portions: [],
    });
  });
});

describe('transformFoods', () => {
  it('sorts by fdc id and drops records with no id or no description', () => {
    const rows = transformFoods([...fixture.SurveyFoods, { fdcId: 1 } as FdcSurveyFood, { description: 'x' } as FdcSurveyFood]);
    expect(rows.map((r) => r.fdc_id)).toEqual([9000001, 9000002, 9000003, 9000004, 9000005, 9000006, 9000007]);
  });
  it('keeps the first of two records with the same fdc id', () => {
    const a = fixture.SurveyFoods[0]!;
    expect(transformFoods([a, { ...a, description: 'copy' }])).toHaveLength(1);
  });
});

describe('foodGroupForWweia', () => {
  it('maps the categories the app shows progress for', () => {
    expect(foodGroupForWweia(1602)).toEqual({ group: 'dairy', eqPer100g: 100 / (1.5 * 28.35) });
    expect(foodGroupForWweia(6410)?.group).toBe('vegetables');
    expect(foodGroupForWweia(7002)?.group).toBe('fruit');
    expect(foodGroupForWweia(2804)?.eqPer100g).toBeCloseTo(100 / 14.175, 9);
  });
  it('has no group for sweets, drinks, fats, mixed dishes or a missing code', () => {
    for (const c of [5702, 7202, 8002, 3002, 3602, 9999, null, undefined]) expect(foodGroupForWweia(c)).toBeNull();
  });
});

describe('ftsQuery', () => {
  it('makes a prefix AND query', () => {
    expect(ftsQuery('scrambled egg')).toBe('"scrambled"* "egg"*');
    expect(ftsQuery('Milk 2%')).toBe('"milk"* "2"*');
  });
  it('cannot be broken by quotes or FTS operators', () => {
    expect(ftsQuery('egg" OR "x')).toBe('"egg"* "or"* "x"*');
    expect(ftsQuery("reese's NEAR(cup)")).toBe('"reese"* "s"* "near"* "cup"*');
  });
  it('is null when there is nothing to search for', () => {
    expect(ftsQuery('')).toBeNull();
    expect(ftsQuery(' %% ')).toBeNull();
  });
});
