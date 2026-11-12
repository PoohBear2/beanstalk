import { afterAll, describe, expect, it } from 'vitest';
import { dailyTargets, NUTRIENT_KEYS } from '@beanstalk/nutrition';
import { foodByDescription, getPortions } from './foodQueries';
import { IDEA_MIN_SHARE, ideaFor, NUTRIENT_IDEAS } from './ideas';
import { isHidden } from './synonyms';
import { hasFoodsDb, openTestFoodDb } from './testDb';

describe('ideaFor', () => {
  it('has ideas for all five nutrients', () => {
    for (const k of NUTRIENT_KEYS) expect(NUTRIENT_IDEAS[k].length).toBeGreaterThanOrEqual(3);
  });
  it('moves through the list and wraps', () => {
    const n = NUTRIENT_IDEAS.calcium_mg.length;
    expect(ideaFor('calcium_mg')).toBe('milk');
    expect(ideaFor('calcium_mg', 1)).toBe('yogurt');
    expect(ideaFor('calcium_mg', n)).toBe('milk');
    expect(ideaFor('calcium_mg', -1)).toBe(NUTRIENT_IDEAS.calcium_mg[n - 1]!.label);
    expect(ideaFor('iron_mg', 2.9)).toBe(NUTRIENT_IDEAS.iron_mg[2]!.label);
  });
});

describe.skipIf(!hasFoodsDb)('ideas against the food database', () => {
  const db = openTestFoodDb();
  afterAll(() => db.close());
  it('each idea is a food whose usual portion gives at least a tenth of a 14-18 daily target', async () => {
    const girl = dailyTargets('female', 15)!;
    const boy = dailyTargets('male', 15)!;
    for (const key of NUTRIENT_KEYS) {
      for (const idea of NUTRIENT_IDEAS[key]) {
        const food = await foodByDescription(db, idea.food);
        expect(food, idea.food).not.toBeNull();
        expect(isHidden(food!)).toBe(false);
        const usual = (await getPortions(db, food!.id)).find((p) => p.isDefault);
        expect(usual, idea.food).toBeDefined();
        const amount = ((food!.per100g[key] ?? 0) * usual!.grams) / 100;
        expect(amount / Math.min(girl[key], boy[key]), `${key}: ${idea.food}`).toBeGreaterThanOrEqual(IDEA_MIN_SHARE);
      }
    }
  });
});
