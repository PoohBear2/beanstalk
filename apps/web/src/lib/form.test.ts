import { describe, expect, it } from 'vitest';
import { ADULT_HEIGHT_CM, parseAge, parseHeight, parseNumber, percentileLabel } from './form';

describe('parseNumber', () => {
  it('reads plain and comma decimals', () => {
    expect(parseNumber('152.5')).toBe(152.5);
    expect(parseNumber(' 152,5 ')).toBe(152.5);
    expect(parseNumber('.5')).toBe(0.5);
    expect(parseNumber('12.')).toBe(12);
  });
  it('rejects empty and junk', () => {
    for (const bad of ['', '   ', 'abc', '5ft', '1.2.3', '1e3', null, undefined]) expect(parseNumber(bad)).toBeNull();
  });
});

describe('parseHeight', () => {
  it('reads cm', () => {
    expect(parseHeight({ unit: 'cm', cm: '140' })).toEqual({ ok: true, value: 140 });
  });
  it('reads feet and inches, either box may be blank', () => {
    const r = parseHeight({ unit: 'ftin', ft: '4', inch: '7' });
    expect(r.ok && r.value).toBeCloseTo(139.7, 6);
    const feetOnly = parseHeight({ unit: 'ftin', ft: '5', inch: '' });
    expect(feetOnly.ok && feetOnly.value).toBeCloseTo(152.4, 6);
    const inchesOnly = parseHeight({ unit: 'ftin', ft: '', inch: '60' });
    expect(inchesOnly.ok && inchesOnly.value).toBeCloseTo(152.4, 6);
  });
  it('ignores the boxes of the other unit', () => {
    expect(parseHeight({ unit: 'cm', cm: '', ft: '5', inch: '2' })).toEqual({ ok: false, error: 'empty' });
  });
  it('reports empty, invalid and out of range', () => {
    expect(parseHeight({ unit: 'ftin' })).toEqual({ ok: false, error: 'empty' });
    expect(parseHeight({ unit: 'cm', cm: 'tall' })).toEqual({ ok: false, error: 'invalid' });
    expect(parseHeight({ unit: 'ftin', ft: '5', inch: '-1' })).toEqual({ ok: false, error: 'invalid' });
    expect(parseHeight({ unit: 'cm', cm: '14' })).toEqual({ ok: false, error: 'range' });
    expect(parseHeight({ unit: 'cm', cm: '1400' })).toEqual({ ok: false, error: 'range' });
    expect(parseHeight({ unit: 'cm', cm: '100' }, ADULT_HEIGHT_CM)).toEqual({ ok: false, error: 'range' });
  });
});

describe('parseAge', () => {
  it('adds months to years', () => {
    expect(parseAge('12', '6', 2, 20)).toEqual({ ok: true, value: 12.5 });
    expect(parseAge('12', '', 2, 20)).toEqual({ ok: true, value: 12 });
    expect(parseAge('20', '0', 2, 20)).toEqual({ ok: true, value: 20 });
  });
  it('rejects bad input', () => {
    expect(parseAge('', '6', 2, 20)).toEqual({ ok: false, error: 'empty' });
    expect(parseAge('12', '12', 2, 20)).toEqual({ ok: false, error: 'invalid' });
    expect(parseAge('12.5', '', 2, 20)).toEqual({ ok: false, error: 'invalid' });
    expect(parseAge('1', '11', 2, 20)).toEqual({ ok: false, error: 'range' });
    expect(parseAge('20', '1', 2, 20)).toEqual({ ok: false, error: 'range' });
  });
});

describe('percentileLabel', () => {
  it('uses the right ending', () => {
    expect(percentileLabel(1)).toBe('1st');
    expect(percentileLabel(2.4)).toBe('2nd');
    expect(percentileLabel(3)).toBe('3rd');
    expect(percentileLabel(11)).toBe('11th');
    expect(percentileLabel(12)).toBe('12th');
    expect(percentileLabel(13)).toBe('13th');
    expect(percentileLabel(21.2)).toBe('21st');
    expect(percentileLabel(50)).toBe('50th');
  });
  it('does not claim precision at the edges', () => {
    expect(percentileLabel(0.2)).toBe('below the 1st');
    expect(percentileLabel(99.7)).toBe('above the 99th');
  });
});
