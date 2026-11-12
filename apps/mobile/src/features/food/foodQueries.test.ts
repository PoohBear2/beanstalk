import { afterAll, describe, expect, it } from 'vitest';
import { foodByDescription, foodsByFdcIds, getFood, getPortions, likeStem, metaMatches, readMeta, searchFoods } from './foodQueries';
import { BUNDLED_FOOD_DB_META } from './foodDbMeta';
import { isHidden, SYNONYMS } from './synonyms';
import { hasFoodsDb, openTestFoodDb } from './testDb';
import type { ReadDb } from './types';

/** These run against the bundled assets/foods.db (node scripts/copy-food-db.mjs). */
describe.skipIf(!hasFoodsDb)('food database', () => {
  const db = openTestFoodDb();
  afterAll(() => db.close());
  const top = async (text: string, opts?: { useFts?: boolean }) => (await searchFoods(db, text, 5, opts)).map((f) => f.description);

  it('has FTS5 with the porter tokenizer in this test runtime (so the FTS path is the one tested)', async () => {
    const rows = await db.getAllAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM food_fts WHERE food_fts MATCH '"egg"*'`);
    expect(rows[0]!.n).toBeGreaterThan(10);
  });

  it.each([
    ['toast', /^Bread, .*toasted/], ['fries', /^Potato, french fries/], ['soda', /^Soft drink/], ['pop', /^Soft drink/],
    ['pb&j', /^Peanut butter and jelly sandwich/], ['mac and cheese', /^Macaroni or noodles with cheese/], ['oj', /^Orange juice/],
    ['eggs', /^Egg, whole, cooked/], ['milk', /^Milk, NFS$/], ['peanut butter', /^Peanut butter$/], ['ketchup', /^Ketchup$/],
    ['burger', /^Hamburger/], ['hot dog', /^Hot dog sandwich/], ['pop tarts', /^Breakfast tart/], ['string cheese', /^Cheese, Mozzarella/],
  ])('"%s" finds %s first', async (typed, want) => {
    expect((await top(typed))[0]).toMatch(want);
    expect((await top(typed, { useFts: false }))[0]).toMatch(want);
  });

  it('gives the reworded matches first, then the words as typed', async () => {
    const found = (await searchFoods(db, 'toast', 60)).map((f) => f.description);
    expect(found[0]).toMatch(/toasted/);
    expect(found.some((d) => d.startsWith('French toast'))).toBe(true);
  });

  it('every synonym leads to at least one food, with and without FTS', async () => {
    for (const typed of Object.keys(SYNONYMS)) {
      expect((await top(typed)).length, typed).toBeGreaterThan(0);
      expect((await top(typed, { useFts: false })).length, `${typed} (LIKE)`).toBeGreaterThan(0);
    }
  });

  it('never returns alcohol, baby food or infant formula', async () => {
    for (const typed of ['beer', 'wine', 'vodka', 'margarita', 'baby', 'formula', 'infant', 'toddler', 'whiskey', 'rum', 'cocktail', 'calorie']) {
      for (const opts of [{}, { useFts: false }]) {
        const found = await searchFoods(db, typed, 50, opts);
        expect(found.filter(isHidden), typed).toEqual([]);
        expect(found.filter((f) => f.wweiaCode !== null && ((f.wweiaCode >= 7502 && f.wweiaCode <= 7506) || (f.wweiaCode >= 9002 && f.wweiaCode <= 9602))), typed).toEqual([]);
      }
    }
    expect(await top('beer')).toContain('Soft drink, root beer');
  });

  it('falls back to LIKE when the FTS query throws', async () => {
    const noFts: ReadDb = {
      getAllAsync: (sql, params) => (sql.includes('food_fts') ? Promise.reject(new Error('no such module: fts5')) : db.getAllAsync(sql, params)),
      getFirstAsync: (sql, params) => db.getFirstAsync(sql, params),
    };
    expect((await searchFoods(noFts, 'eggs', 5))[0]!.description).toMatch(/^Egg, whole, cooked/);
    expect((await searchFoods(noFts, 'tomatoes', 5)).length).toBeGreaterThan(0);
  });

  it('respects the limit and returns nothing for nothing', async () => {
    expect(await searchFoods(db, 'chicken', 7)).toHaveLength(7);
    expect(await searchFoods(db, '   ', 10)).toEqual([]);
    expect(await searchFoods(db, 'zzzzqq', 10)).toEqual([]);
    expect(await searchFoods(db, `"; DROP TABLE food; --`, 10)).toEqual([]);
    expect(await searchFoods(db, '% _ \\', 10, { useFts: false })).toEqual([]);
  });

  it('reads a food with its nutrients, group and portions', async () => {
    const milk = await foodByDescription(db, 'Milk, NFS');
    expect(milk).not.toBeNull();
    expect(milk!.foodGroup).toBe('dairy');
    expect(milk!.per100g.calcium_mg).toBeGreaterThan(100);
    expect(milk!.wweiaCode).toBe(1004);
    expect(await getFood(db, milk!.id)).toEqual(milk);
    expect(await foodsByFdcIds(db, [milk!.fdcId])).toEqual([milk]);
    expect(await getFood(db, -1)).toBeNull();
    const portions = await getPortions(db, milk!.id);
    expect(portions.filter((p) => p.isDefault)).toHaveLength(1);
    expect(portions.find((p) => p.description === '1 cup')!.grams).toBe(244);
  });

  it('matches the meta rows the app was built with', async () => {
    const meta = await readMeta(db);
    expect(metaMatches(meta, BUNDLED_FOOD_DB_META)).toBe(true);
    expect(metaMatches({ ...meta, build_date: '2020-01-01' }, BUNDLED_FOOD_DB_META)).toBe(false);
    expect(metaMatches({}, BUNDLED_FOOD_DB_META)).toBe(false);
  });
});

describe('likeStem', () => {
  it.each([['eggs', 'egg'], ['berries', 'berr'], ['tomatoes', 'tomato'], ['glass', 'glass'], ['oj', 'oj'], ['rice', 'rice'], ['gas', 'gas']])('%s -> %s', (w, s) => expect(likeStem(w)).toBe(s));
});
