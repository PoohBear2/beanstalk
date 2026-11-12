import { describe, expect, it } from 'vitest';
import { expandQuery, isHidden, plainQuery, SYNONYMS, visibleFoods, words } from './synonyms';

describe('expandQuery', () => {
  it.each([
    ['toast', 'bread toasted'], ['Toast', 'bread toasted'], ['fries', 'french fries'], ['soda', 'soft drink'], ['pop', 'soft drink'],
    ['pb&j', 'peanut butter jelly sandwich'], ['PB & J', 'peanut butter jelly sandwich'], ['mac and cheese', 'macaroni cheese'],
    ['mac n cheese', 'macaroni cheese'], ['oj', 'orange juice'], ['hot dog', 'hot dog sandwich'], ['donut', 'doughnut'],
  ])('%s -> %s', (typed, want) => expect(expandQuery(typed)).toBe(want));

  it('keeps a longer phrase whole', () => {
    expect(expandQuery('french toast')).toBe('french toast');
    expect(expandQuery('french fries')).toBe('french fries');
    expect(expandQuery('tortilla chips')).toBe('tortilla chips');
    expect(expandQuery('egg roll')).toBe('egg roll');
  });
  it('rewords inside a longer phrase and drops stop words', () => {
    expect(expandQuery('toast with butter')).toBe('bread toasted butter');
    expect(expandQuery('a burger and fries')).toBe('hamburger french fries');
  });
  it('leaves unknown words alone', () => expect(expandQuery('Kiwi fruit')).toBe('kiwi fruit'));
  it('is empty for nothing', () => expect(expandQuery('  ')).toBe(''));
});

describe('table', () => {
  it('has about forty or more teen-typical entries, all lower-case single-spaced', () => {
    const keys = Object.keys(SYNONYMS);
    expect(keys.length).toBeGreaterThanOrEqual(40);
    for (const k of keys) expect(k).toMatch(/^[a-z0-9]+( [a-z0-9]+)*$/);
    for (const v of Object.values(SYNONYMS)) expect(v).toMatch(/^[a-z0-9]+( [a-z0-9]+)*$/);
  });
});

describe('words / plainQuery', () => {
  it('splits, lower-cases and drops apostrophes', () => expect(words("Reese's  Cups!")).toEqual(['reeses', 'cups']));
  it('drops stop words only', () => expect(plainQuery('Rice and beans with the cheese')).toBe('rice beans cheese'));
});

describe('isHidden', () => {
  it.each([
    [{ description: 'Beer', category: 'Beer', wweiaCode: 7502 }],
    [{ description: 'Wine, table, red', category: 'Wine', wweiaCode: 7504 }],
    [{ description: 'Margarita', category: 'Liquor and cocktails', wweiaCode: 7506 }],
    [{ description: 'Baby Toddler carrots', category: 'Baby food: vegetables', wweiaCode: 9006 }],
    [{ description: 'Enfamil', category: 'Formula, ready-to-feed', wweiaCode: 9402 }],
    [{ description: 'Human milk', category: 'Human milk', wweiaCode: 9602 }],
    [{ description: 'Whiskey', category: 'Liquor and cocktails', wweiaCode: null }],
    [{ description: 'Something', category: 'Baby juice' }],
    [{ description: 'Wine, nonalcoholic', category: 'Fruit drinks', wweiaCode: 7204 }],
    [{ description: 'Bread, reduced calorie and/or high fiber, white', category: 'Yeast breads', wweiaCode: 4202 }],
  ])('hides %o', (food) => expect(isHidden(food)).toBe(true));

  it.each([
    [{ description: 'Soft drink, root beer', category: 'Soft drinks', wweiaCode: 7202 }],
    [{ description: 'Cheese,  with wine', category: 'Cheese', wweiaCode: 1602 }],
    [{ description: 'Fruit cocktail, canned', category: 'Other fruits and fruit salads', wweiaCode: 6018 }],
    [{ description: 'Bread, white, special formula, added fiber', category: 'Yeast breads', wweiaCode: 4202 }],
    [{ description: 'Milk, whole', category: 'Milk, whole', wweiaCode: 1002 }],
    [{ description: 'Protein powder, NFS', category: 'Protein and nutritional powders', wweiaCode: 9802 }],
  ])('shows %o', (food) => expect(isHidden(food)).toBe(false));

  it('filters a list', () => expect(visibleFoods([{ description: 'Beer', wweiaCode: 7502 }, { description: 'Milk, NFS', wweiaCode: 1004 }]).map((f) => f.description)).toEqual(['Milk, NFS']));
});
