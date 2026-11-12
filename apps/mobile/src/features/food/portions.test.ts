import { describe, expect, it } from 'vitest';
import { HAND_CUES } from '@beanstalk/nutrition';
import { amountText, resolveAmount, defaultPortionIndex, formatGrams, formatQuantity, handCueKey, parseGrams, portionName, shownPortions, stepQuantity } from './portions';
import type { FoodPortion } from './types';

const butter: FoodPortion[] = [
  { description: '1 cup', grams: 224, isDefault: false },
  { description: '1 tablespoon', grams: 14, isDefault: false },
  { description: 'Guideline amount per slice of bread/roll', grams: 7, isDefault: false },
  { description: '1 100 calorie package', grams: 20, isDefault: false },
  { description: '1 cubic inch', grams: 3.9, isDefault: false },
  { description: 'Quantity not specified', grams: 14, isDefault: true },
];

describe('shownPortions', () => {
  it('puts the usual amount first and drops guideline, energy-named and inch portions', () => {
    expect(shownPortions(butter).map((p) => p.description)).toEqual(['Quantity not specified', '1 cup', '1 tablespoon']);
  });
  it('names the default plainly and preselects it', () => {
    const shown = shownPortions(butter);
    expect(portionName(shown[0]!)).toBe('Usual amount');
    expect(portionName(shown[1]!)).toBe('1 cup');
    expect(defaultPortionIndex(shown)).toBe(0);
    expect(defaultPortionIndex([{ description: '1 cup', grams: 240, isDefault: false }])).toBe(0);
  });
  it('drops portions with no weight', () => expect(shownPortions([{ description: '1 cup', grams: 0, isDefault: false }])).toEqual([]));
});

describe('quantity', () => {
  it('steps by a half between ½ and 20', () => {
    expect(stepQuantity(1, 1)).toBe(1.5);
    expect(stepQuantity(1, -1)).toBe(0.5);
    expect(stepQuantity(0.5, -1)).toBe(0.5);
    expect(stepQuantity(20, 1)).toBe(20);
    expect(stepQuantity(1.3, 1)).toBe(2);
  });
  it('formats halves', () => {
    expect(formatQuantity(0.5)).toBe('½');
    expect(formatQuantity(1)).toBe('1');
    expect(formatQuantity(2.5)).toBe('2½');
    expect(formatQuantity(0.33)).toBe('0.3');
  });
});

describe('grams', () => {
  it('parses typed grams', () => {
    expect(parseGrams('150')).toBe(150);
    expect(parseGrams('12,5')).toBe(12.5);
    expect(parseGrams('')).toBeNull();
    expect(parseGrams('0')).toBeNull();
    expect(parseGrams('abc')).toBeNull();
    expect(parseGrams('99999')).toBeNull();
  });
  it('formats', () => {
    expect(formatGrams(244)).toBe('244 g');
    expect(formatGrams(3.94)).toBe('3.9 g');
  });
  it('describes the amount eaten', () => {
    expect(amountText(1, { description: '1 cup' }, null)).toBe('1 cup');
    expect(amountText(2, { description: '1 egg' }, null)).toBe('2 × 1 egg');
    expect(amountText(1.5, { description: 'Quantity not specified' }, null)).toBe('1½ × Usual amount');
    expect(amountText(2, { description: '1 cup' }, 150)).toBe('150 g');
  });
});

describe('handCueKey', () => {
  it.each([[2202, 'palm'], [8002, 'thumb_tip'], [8012, 'thumb_tip'], [8402, 'thumb'], [2804, 'cupped_hand'], [4004, 'fist'], [1004, 'fist'], [null, 'fist']] as const)('category %s -> %s', (code, key) => {
    expect(handCueKey({ wweiaCode: code })).toBe(key);
    expect(HAND_CUES[key].note.length).toBeGreaterThan(0);
  });
});

describe('resolveAmount', () => {
  const shown = shownPortions(butter);
  it('uses the picked portion and quantity', () => expect(resolveAmount(shown, { index: 2, quantity: 2, gramsText: '' })).toEqual({ portion: { description: '1 tablespoon', grams: 14 }, quantity: 2, amount: '2 × 1 tablespoon' }));
  it('lets typed grams win', () => expect(resolveAmount(shown, { index: 2, quantity: 2, gramsText: '30' })).toEqual({ portion: { description: '30 g', grams: 30 }, quantity: 1, amount: '30 g' }));
  it('is null for unusable grams or no portion', () => {
    expect(resolveAmount(shown, { index: 0, quantity: 1, gramsText: '0' })).toBeNull();
    expect(resolveAmount([], { index: 0, quantity: 1, gramsText: '' })).toBeNull();
    expect(resolveAmount([], { index: 0, quantity: 1, gramsText: '80' })!.portion.grams).toBe(80);
  });
});
