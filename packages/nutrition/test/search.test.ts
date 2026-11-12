import { describe, expect, it } from 'vitest';
import { rankFoods, tokenize } from '../src/search';

const foods = [
  { id: 1, description: 'Milk, whole' },
  { id: 2, description: 'Milk, reduced fat (2%)' },
  { id: 3, description: 'Milk, NFS' },
  { id: 4, description: 'Chocolate milk, made from dry mix with whole milk' },
  { id: 5, description: 'Coffee, with milk' },
  { id: 6, description: 'Egg, whole, fried, NS as to fat' },
  { id: 7, description: 'Egg omelet or scrambled egg, NS as to fat' },
  { id: 8, description: 'Egg salad sandwich' },
  { id: 9, description: 'Banana, raw' },
  { id: 10, description: 'Banana chips' },
  { id: 11, description: 'Bread, banana' },
  { id: 12, description: 'Chicken nuggets, from fast food' },
  { id: 13, description: 'Chicken nuggets, NFS' },
  { id: 14, description: 'Eggplant, cooked' },
];
const ids = (q: string, limit?: number) => rankFoods(q, foods, limit).map((f) => f.id);

describe('tokenize', () => {
  it('lowercases, splits on punctuation, keeps digits', () => {
    expect(tokenize('Milk, reduced fat (2%)')).toEqual(['milk', 'reduced', 'fat', '2']);
    expect(tokenize("  Reese's  Cup ")).toEqual(['reeses', 'cup']);
    expect(tokenize('')).toEqual([]);
  });
});

describe('rankFoods', () => {
  it('returns nothing for an empty query', () => {
    expect(ids('')).toEqual([]);
    expect(ids('  ,')).toEqual([]);
  });
  it('needs every query token to start some word of the description', () => {
    expect(ids('ban')).toEqual([9, 10, 11]);
    expect(ids('milk choc')).toEqual([4]);
    expect(ids('zebra')).toEqual([]);
    expect(ids('milk zebra')).toEqual([]);
  });
  it('puts the generic entry (NFS, NS as to) first, then shorter descriptions', () => {
    expect(ids('milk')).toEqual([3, 1, 2, 4, 5]);
    expect(ids('chicken nug')).toEqual([13, 12]);
  });
  it('puts descriptions that start with the query word before ones that contain it later', () => {
    expect(ids('banana')).toEqual([9, 10, 11]);
  });
  it('puts whole-word matches before prefix matches', () => {
    expect(ids('egg')).toEqual([6, 7, 8, 14]);
  });
  it('matches plurals to singulars both ways', () => {
    expect(ids('eggs')).toEqual([6, 7, 8]);
    expect(ids('chicken nugget')).toEqual([13, 12]);
    expect(ids('bananas')).toEqual([9, 10, 11]);
  });
  it('matches -ies, -oes and -es plurals', () => {
    const more = [
      { id: 1, description: 'Blueberries, raw' },
      { id: 2, description: 'Cookie, chocolate chip' },
      { id: 3, description: 'Tomatoes, raw' },
      { id: 4, description: 'Sandwich, NFS' },
    ];
    expect(rankFoods('blueberry', more).map((f) => f.id)).toEqual([1]);
    expect(rankFoods('cookies', more).map((f) => f.id)).toEqual([2]);
    expect(rankFoods('tomato', more).map((f) => f.id)).toEqual([3]);
    expect(rankFoods('sandwiches', more).map((f) => f.id)).toEqual([4]);
  });
  it('finds a percentage', () => {
    expect(ids('milk 2%')).toEqual([2]);
  });
  it('ignores word order and case', () => {
    expect(ids('SCRAMBLED egg')).toEqual([7]);
    expect(ids('whole milk')).toEqual([1, 4]);
  });
  it('honours the limit', () => {
    expect(ids('milk', 2)).toEqual([3, 1]);
    expect(ids('milk', 0)).toEqual([]);
  });
  it('is stable for equal candidates and does not change its input', () => {
    const same = [
      { id: 'b', description: 'Apple, raw' },
      { id: 'a', description: 'Apple, raw' },
    ];
    expect(rankFoods('apple', same).map((f) => f.id)).toEqual(['b', 'a']);
    expect(same[0]!.id).toBe('b');
  });
  it('returns the same objects it was given', () => {
    expect(rankFoods('eggplant', foods)[0]).toBe(foods[13]);
  });
});
