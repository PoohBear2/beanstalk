import { afterAll, describe, expect, it } from 'vitest';
import { ADDITION_OPTIONS, FORGOTTEN_FOODS, isAddition, isDrink, mealPrompts } from '@beanstalk/nutrition';
import { foodByDescription, getPortions, searchFoods } from './foodQueries';
import { ADDITION_FOODS, DRINK_FOODS, DRINK_OPTIONS, FORGOTTEN_SEARCH } from './quickAdds';
import { hasFoodsDb, openTestFoodDb } from './testDb';

describe('quick adds', () => {
  it('covers every option the prompts can offer', () => {
    expect(Object.keys(ADDITION_FOODS).sort()).toEqual([...ADDITION_OPTIONS].sort());
    expect(Object.keys(DRINK_FOODS).sort()).toEqual([...DRINK_OPTIONS].sort());
    expect(Object.keys(FORGOTTEN_SEARCH).sort()).toEqual([...FORGOTTEN_FOODS].sort());
  });
});

describe.skipIf(!hasFoodsDb)('quick adds against the food database', () => {
  const db = openTestFoodDb();
  afterAll(() => db.close());

  it('each addition is a food with a usual amount, and logging it answers the question', async () => {
    const rice = await foodByDescription(db, 'Rice, white, cooked, NS as to fat');
    expect(mealPrompts([{ wweiaCategory: rice!.wweiaCode }]).askAdditions).toBe(true);
    for (const description of Object.values(ADDITION_FOODS)) {
      const food = await foodByDescription(db, description);
      expect(food, description).not.toBeNull();
      expect((await getPortions(db, food!.id)).some((p) => p.isDefault), description).toBe(true);
      expect(isAddition({ wweiaCategory: food!.wweiaCode }), description).toBe(true);
      expect(mealPrompts([{ wweiaCategory: rice!.wweiaCode }, { wweiaCategory: food!.wweiaCode }]).askAdditions).toBe(false);
    }
  });

  it('each drink is a drink with a usual amount', async () => {
    for (const description of Object.values(DRINK_FOODS)) {
      const food = await foodByDescription(db, description);
      expect(food, description).not.toBeNull();
      expect((await getPortions(db, food!.id)).some((p) => p.isDefault), description).toBe(true);
      expect(isDrink({ wweiaCategory: food!.wweiaCode }), description).toBe(true);
    }
  });

  it('each forgotten-food search finds something', async () => {
    for (const text of Object.values(FORGOTTEN_SEARCH)) if (text !== '') expect((await searchFoods(db, text, 3)).length, text).toBeGreaterThan(0);
  });
});
