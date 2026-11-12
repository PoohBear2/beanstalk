import { describe, expect, it } from 'vitest';
import { parseFoodPhrase } from '../src/voiceParser';

const p = parseFoodPhrase;

describe('parseFoodPhrase: the brief\'s examples', () => {
  it('two eggs and a slice of toast', () => {
    expect(p('two eggs and a slice of toast')).toEqual([
      { quantity: 2, food: 'eggs' },
      { quantity: 1, unit: 'slice', food: 'toast' },
    ]);
  });
  it('1 cup of milk', () => {
    expect(p('1 cup of milk')).toEqual([{ quantity: 1, unit: 'cup', food: 'milk' }]);
  });
  it('half a banana', () => {
    expect(p('half a banana')).toEqual([{ quantity: 0.5, food: 'banana' }]);
  });
  it('a bowl of cereal with milk', () => {
    expect(p('a bowl of cereal with milk')).toEqual([
      { quantity: 1, unit: 'bowl', food: 'cereal' },
      { quantity: 1, food: 'milk' },
    ]);
  });
});

describe('parseFoodPhrase: quantities', () => {
  it('reads number words one to twelve', () => {
    const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    words.forEach((w, i) => expect(p(`${w} grapes`)).toEqual([{ quantity: i + 1, food: 'grapes' }]));
  });
  it('reads a and an as 1', () => {
    expect(p('an apple')).toEqual([{ quantity: 1, food: 'apple' }]);
    expect(p('a banana')).toEqual([{ quantity: 1, food: 'banana' }]);
  });
  it('defaults to 1 with no quantity', () => {
    expect(p('pizza')).toEqual([{ quantity: 1, food: 'pizza' }]);
    expect(p('some rice')).toEqual([{ quantity: 1, food: 'rice' }]);
  });
  it('reads digits and decimals', () => {
    expect(p('3 pancakes')).toEqual([{ quantity: 3, food: 'pancakes' }]);
    expect(p('1.5 cups of rice')).toEqual([{ quantity: 1.5, unit: 'cup', food: 'rice' }]);
  });
  it('reads fractions and mixed numbers', () => {
    expect(p('1/2 cup of yogurt')).toEqual([{ quantity: 0.5, unit: 'cup', food: 'yogurt' }]);
    expect(p('1 1/2 cups oatmeal')).toEqual([{ quantity: 1.5, unit: 'cup', food: 'oatmeal' }]);
    expect(p('3/4 cup berries')).toEqual([{ quantity: 0.75, unit: 'cup', food: 'berries' }]);
    expect(p('½ avocado')).toEqual([{ quantity: 0.5, food: 'avocado' }]);
    expect(p('1½ cups pasta')).toEqual([{ quantity: 1.5, unit: 'cup', food: 'pasta' }]);
  });
  it('reads half and quarter in their spoken forms', () => {
    expect(p('half a cup of milk')).toEqual([{ quantity: 0.5, unit: 'cup', food: 'milk' }]);
    expect(p('a half cup of milk')).toEqual([{ quantity: 0.5, unit: 'cup', food: 'milk' }]);
    expect(p('half of a sandwich')).toEqual([{ quantity: 0.5, food: 'sandwich' }]);
    expect(p('a quarter cup of nuts')).toEqual([{ quantity: 0.25, unit: 'cup', food: 'nuts' }]);
    expect(p('quarter of a pizza')).toEqual([{ quantity: 0.25, food: 'pizza' }]);
    expect(p('three quarters of a cup of rice')).toEqual([{ quantity: 0.75, unit: 'cup', food: 'rice' }]);
    expect(p('a third of a cup of oats')[0]!.quantity).toBeCloseTo(1 / 3, 9);
    expect(p('two thirds of a cup of oats')[0]!.quantity).toBeCloseTo(2 / 3, 9);
  });
  it('reads "and a half" without splitting there', () => {
    expect(p('one and a half cups of rice')).toEqual([{ quantity: 1.5, unit: 'cup', food: 'rice' }]);
    expect(p('two and a half slices of pizza')).toEqual([{ quantity: 2.5, unit: 'slice', food: 'pizza' }]);
    expect(p('2 and a half bananas')).toEqual([{ quantity: 2.5, food: 'bananas' }]);
    expect(p('a cup and a half of milk')).toEqual([{ quantity: 1.5, unit: 'cup', food: 'milk' }]);
    expect(p('one and a quarter cups of flour')).toEqual([{ quantity: 1.25, unit: 'cup', food: 'flour' }]);
  });
  it('still splits "and half a ..." after a food', () => {
    expect(p('an egg and half a banana')).toEqual([
      { quantity: 1, food: 'egg' },
      { quantity: 0.5, food: 'banana' },
    ]);
  });
  it('reads a couple, a few, a dozen', () => {
    expect(p('a couple of eggs')).toEqual([{ quantity: 2, food: 'eggs' }]);
    expect(p('a couple cookies')).toEqual([{ quantity: 2, food: 'cookies' }]);
    expect(p('couple of tacos')).toEqual([{ quantity: 2, food: 'tacos' }]);
    expect(p('a few crackers')).toEqual([{ quantity: 3, food: 'crackers' }]);
    expect(p('a dozen wings')).toEqual([{ quantity: 12, food: 'wings' }]);
    expect(p('half a dozen eggs')).toEqual([{ quantity: 6, food: 'eggs' }]);
  });
  it('does not take a milk-fat percentage for a quantity', () => {
    expect(p('1 cup of 2% milk')).toEqual([{ quantity: 1, unit: 'cup', food: '2% milk' }]);
    expect(p('2% milk')).toEqual([{ quantity: 1, food: '2% milk' }]);
    expect(p('a glass of two percent milk')).toEqual([{ quantity: 1, unit: 'glass', food: '2% milk' }]);
    expect(p('1 percent milk')).toEqual([{ quantity: 1, food: '1% milk' }]);
  });
});

describe('parseFoodPhrase: units', () => {
  it('normalises every unit to one spelling', () => {
    const cases: [string, string][] = [
      ['2 cups of milk', 'cup'],
      ['2 slices of bread', 'slice'],
      ['3 pieces of chicken', 'piece'],
      ['2 bowls of soup', 'bowl'],
      ['2 glasses of water', 'glass'],
      ['1 tbsp of butter', 'tbsp'],
      ['2 tablespoons of peanut butter', 'tbsp'],
      ['1 tsp of sugar', 'tsp'],
      ['2 teaspoons of honey', 'tsp'],
      ['4 oz of chicken', 'oz'],
      ['4 ounces of chicken', 'oz'],
      ['100 g of rice', 'g'],
      ['100 grams of rice', 'g'],
      ['250 ml of juice', 'ml'],
      ['a handful of almonds', 'handful'],
      ['2 handfuls of chips', 'handful'],
    ];
    for (const [text, unit] of cases) expect(p(text)[0]!.unit, text).toBe(unit);
  });
  it('reads a unit stuck to its number', () => {
    expect(p('200g chicken')).toEqual([{ quantity: 200, unit: 'g', food: 'chicken' }]);
    expect(p('250ml orange juice')).toEqual([{ quantity: 250, unit: 'ml', food: 'orange juice' }]);
    expect(p('8oz steak')).toEqual([{ quantity: 8, unit: 'oz', food: 'steak' }]);
  });
  it('works without "of"', () => {
    expect(p('2 cups milk')).toEqual([{ quantity: 2, unit: 'cup', food: 'milk' }]);
    expect(p('2 tbsp peanut butter')).toEqual([{ quantity: 2, unit: 'tbsp', food: 'peanut butter' }]);
  });
  it('reads a unit with no number as 1', () => {
    expect(p('glass of water')).toEqual([{ quantity: 1, unit: 'glass', food: 'water' }]);
    expect(p('slice of pizza')).toEqual([{ quantity: 1, unit: 'slice', food: 'pizza' }]);
  });
  it('keeps unit words that are part of a food name', () => {
    expect(p('glass noodles')).toEqual([{ quantity: 1, food: 'glass noodles' }]);
    expect(p('cup noodles')).toEqual([{ quantity: 1, food: 'cup noodles' }]);
  });
  it('handles hyphens', () => {
    expect(p('a half-cup of rice')).toEqual([{ quantity: 0.5, unit: 'cup', food: 'rice' }]);
  });
});

describe('parseFoodPhrase: connectors', () => {
  it('splits on and, with, plus, commas, ampersand, then', () => {
    expect(p('toast, eggs, and bacon').map((x) => x.food)).toEqual(['toast', 'eggs', 'bacon']);
    expect(p('rice plus beans').map((x) => x.food)).toEqual(['rice', 'beans']);
    expect(p('chicken & rice').map((x) => x.food)).toEqual(['chicken', 'rice']);
    expect(p('pasta with tomato sauce and cheese').map((x) => x.food)).toEqual(['pasta', 'tomato sauce', 'cheese']);
    expect(p('a sandwich then an apple').map((x) => x.food)).toEqual(['sandwich', 'apple']);
    expect(p('soup; crackers').map((x) => x.food)).toEqual(['soup', 'crackers']);
  });
  it('keeps quantities per item', () => {
    expect(p('2 eggs, 1 slice of toast with butter and a glass of orange juice')).toEqual([
      { quantity: 2, food: 'eggs' },
      { quantity: 1, unit: 'slice', food: 'toast' },
      { quantity: 1, food: 'butter' },
      { quantity: 1, unit: 'glass', food: 'orange juice' },
    ]);
  });
  it('keeps foods whose name has "and" in it', () => {
    expect(p('a bowl of mac and cheese')).toEqual([{ quantity: 1, unit: 'bowl', food: 'mac and cheese' }]);
    expect(p('macaroni and cheese and an apple').map((x) => x.food)).toEqual(['macaroni and cheese', 'apple']);
    expect(p('a peanut butter and jelly sandwich')).toEqual([{ quantity: 1, food: 'peanut butter and jelly sandwich' }]);
    expect(p('fish and chips').map((x) => x.food)).toEqual(['fish and chips']);
    expect(p('a ham and cheese sandwich with chips').map((x) => x.food)).toEqual(['ham and cheese sandwich', 'chips']);
    expect(p('coffee with half and half').map((x) => x.food)).toEqual(['coffee', 'half and half']);
  });
});

describe('parseFoodPhrase: messy input', () => {
  it('ignores case, extra spaces and end punctuation', () => {
    expect(p('  Two   EGGS and A Slice of Toast.  ')).toEqual([
      { quantity: 2, food: 'eggs' },
      { quantity: 1, unit: 'slice', food: 'toast' },
    ]);
    expect(p('pizza!!!')).toEqual([{ quantity: 1, food: 'pizza' }]);
  });
  it('drops lead-ins and filler words', () => {
    expect(p('I had two eggs and toast for breakfast')).toEqual([
      { quantity: 2, food: 'eggs' },
      { quantity: 1, food: 'toast' },
    ]);
    expect(p('um i ate like a bowl of cereal')).toEqual([{ quantity: 1, unit: 'bowl', food: 'cereal' }]);
    expect(p('for lunch I had a turkey sandwich, and then also an apple')).toEqual([
      { quantity: 1, food: 'turkey sandwich' },
      { quantity: 1, food: 'apple' },
    ]);
    expect(p('i drank a glass of water')).toEqual([{ quantity: 1, unit: 'glass', food: 'water' }]);
    expect(p('about 2 cups of rice')).toEqual([{ quantity: 2, unit: 'cup', food: 'rice' }]);
  });
  it('drops empty pieces from doubled or dangling connectors', () => {
    expect(p('eggs and and toast,, ').map((x) => x.food)).toEqual(['eggs', 'toast']);
    expect(p('and toast').map((x) => x.food)).toEqual(['toast']);
    expect(p('toast with')).toEqual([{ quantity: 1, food: 'toast' }]);
  });
  it('drops a quantity or unit with no food', () => {
    expect(p('two')).toEqual([]);
    expect(p('2 cups')).toEqual([]);
    expect(p('a cup of')).toEqual([]);
  });
  it('returns nothing for nothing', () => {
    expect(p('')).toEqual([]);
    expect(p('   ')).toEqual([]);
    expect(p('...,,,')).toEqual([]);
    expect(p('and')).toEqual([]);
  });
  it('keeps apostrophes and multi-word foods', () => {
    expect(p("a reese's cup")).toEqual([{ quantity: 1, food: "reese's cup" }]);
    expect(p('2 slices of whole wheat bread')).toEqual([{ quantity: 2, unit: 'slice', food: 'whole wheat bread' }]);
  });
  it('never returns a quantity that is zero, negative or not a number', () => {
    for (const text of ['0 eggs', '0/0 cups of milk', '1/0 apple', '-2 eggs']) {
      for (const item of p(text)) {
        expect(Number.isFinite(item.quantity), text).toBe(true);
        expect(item.quantity, text).toBeGreaterThan(0);
      }
    }
  });
  it('splits a run of items said with no connector, at the next number', () => {
    expect(p('one apple one banana')).toEqual([
      { quantity: 1, food: 'apple' },
      { quantity: 1, food: 'banana' },
    ]);
    expect(p('2 eggs 1 slice of toast')).toEqual([
      { quantity: 2, food: 'eggs' },
      { quantity: 1, unit: 'slice', food: 'toast' },
    ]);
    expect(p('a three bean salad')).toEqual([{ quantity: 1, food: 'three bean salad' }]);
    expect(p('a glass of 2% milk')).toEqual([{ quantity: 1, unit: 'glass', food: '2% milk' }]);
  });
  it('skips a size word in front of a unit', () => {
    expect(p('a big bowl of pasta')).toEqual([{ quantity: 1, unit: 'bowl', food: 'pasta' }]);
    expect(p('two small glasses of juice')).toEqual([{ quantity: 2, unit: 'glass', food: 'juice' }]);
    expect(p('a large apple')).toEqual([{ quantity: 1, food: 'large apple' }]);
  });
  it('leaves the food words as spoken', () => {
    expect(p('three scrambled eggs')).toEqual([{ quantity: 3, food: 'scrambled eggs' }]);
    expect(p('two chicken nuggets')).toEqual([{ quantity: 2, food: 'chicken nuggets' }]);
  });
});
