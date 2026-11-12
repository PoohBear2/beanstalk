import { afterAll, describe, expect, it } from 'vitest';
import { getPortions, searchFoods } from './foodQueries';
import { resolveAmount } from './portions';
import { hasFoodsDb, openTestFoodDb } from './testDb';
import { chooseOther, matchPhrase, type FoodLookup } from './voiceItems';

describe.skipIf(!hasFoodsDb)('matchPhrase', () => {
  const db = openTestFoodDb();
  afterAll(() => db.close());
  const lookup: FoodLookup = { search: (t, n) => searchFoods(db, t, n), portions: (id) => getPortions(db, id) };

  it('"two eggs and a slice of toast" becomes two confirmable items', async () => {
    const items = await matchPhrase('two eggs and a slice of toast', lookup);
    expect(items.map((i) => i.said)).toEqual(['2 eggs', '1 slice toast']);
    expect(items[0]!.food!.description).toBe('Egg, whole, cooked, NS as to cooking method');
    expect(resolveAmount(items[0]!.portions, items[0]!.value)).toMatchObject({ quantity: 2, amount: '2 × 1 egg', portion: { grams: 50 } });
    expect(items[1]!.food!.description).toMatch(/^Bread, .*toasted/);
    expect(resolveAmount(items[1]!.portions, items[1]!.value)!.amount).toMatch(/slice/);
    expect(items[0]!.others.length).toBeGreaterThan(0);
  });

  it('takes a spoken weight as grams', async () => {
    const [rice] = await matchPhrase('200 grams of rice', lookup);
    expect(rice!.value.gramsText).toBe('200');
    expect(resolveAmount(rice!.portions, rice!.value)).toMatchObject({ amount: '200 g', portion: { grams: 200 } });
  });

  it('keeps an item nothing matches, with no food', async () => {
    const items = await matchPhrase('a glass of milk and zzqqx', lookup);
    expect(items).toHaveLength(2);
    expect(items[0]!.food!.description).toBe('Milk, NFS');
    expect(resolveAmount(items[0]!.portions, items[0]!.value)!.portion.grams).toBe(244);
    expect(items[1]).toMatchObject({ food: null, others: [], portions: [] });
  });

  it('is empty for nothing said', async () => expect(await matchPhrase('  ', lookup)).toEqual([]));

  it('switches to another match and guesses the amount again', async () => {
    const [eggs] = await matchPhrase('two eggs', lookup);
    const other = eggs!.others[0]!;
    const swapped = await chooseOther(eggs!, other, lookup);
    expect(swapped.food).toEqual(other);
    expect(swapped.others.map((f) => f.id)).toContain(eggs!.food!.id);
    expect(swapped.others.map((f) => f.id)).not.toContain(other.id);
    expect(swapped.value.quantity).toBe(2);
    expect(swapped.key).toBe(eggs!.key);
  });
});
