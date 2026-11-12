import { describe, expect, it } from 'vitest';
import { daysLoggedLine, gapQuestion, groupLine, handCueLine, shortName } from './copy';

describe('copy helpers', () => {
  it('shortens database descriptions', () => {
    expect(shortName('Milk, NFS')).toBe('Milk');
    expect(shortName('Egg, whole, cooked, NS as to cooking method')).toBe('Egg, whole, cooked');
    expect(shortName('Bread, NS as to major flour, toasted')).toBe('Bread, toasted');
    expect(shortName('Peanut butter')).toBe('Peanut butter');
    expect(shortName('Pizza with meat other than pepperoni, from restaurant or fast food')).toBe('Pizza with meat other than pe…');
    expect(shortName('NFS')).toBe('NFS');
  });
  it('asks about a gap with clock times', () => {
    expect(gapQuestion({ fromMinute: 480, toMinute: 750, kind: 'between' })).toBe('Anything between 8:00 am and 12:30 pm?');
    expect(gapQuestion({ fromMinute: 420, toMinute: 1200, kind: 'nothing_logged' })).toBe('Nothing is logged today yet.');
  });
  it('counts logged days', () => {
    expect(daysLoggedLine(3, 7)).toBe('3 of 7 days logged');
    expect(daysLoggedLine(9, 7)).toBe('7 of 7 days logged');
  });
  it('writes amounts only', () => {
    expect(groupLine(1.52, 3, 'cups')).toBe('1.5 of 3 cups');
    expect(groupLine(2, null, 'oz')).toBe('2 oz');
  });
  it('writes the hand cue', () => expect(handCueLine('Your fist', 'about 1 cup')).toBe('Your fist: about 1 cup.'));
});
