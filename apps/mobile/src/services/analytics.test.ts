import { describe, expect, it } from 'vitest';
import { clean, EVENTS, setSink, track } from './analytics';

describe('analytics allowlist', () => {
  it('drops unknown events', () => {
    expect(clean('height_entered', { cm: 165 })).toBeNull();
    expect(clean('__proto__')).toBeNull();
  });
  it('keeps only listed properties with listed values', () => {
    expect(clean('onboarding_step', { step: 'height', index: 5, heightCm: 165, dob: '2012-05-01', name: 'Sam' })).toEqual({ name: 'onboarding_step', props: { step: 'height', index: 5 } });
    expect(clean('onboarding_step', { step: '165 cm', index: 165 })).toEqual({ name: 'onboarding_step', props: {} });
    expect(clean('result_viewed', { method: 'khamis-roche', pointCm: 178 })!.props).toEqual({ method: 'khamis-roche' });
  });
  it('no event can carry a health or identity field', () => {
    const banned = /height|weight|cm|kg|age|dob|birth|sex|puberty|period|menarche|name|food|percentile|parent|mother|father/i;
    for (const props of Object.values(EVENTS)) for (const p of props) expect(p).not.toMatch(banned);
    // a free number can never get through: every numeric property is a small step counter
    expect(clean('onboarding_step', { index: 172.5 })!.props).toEqual({});
    expect(clean('onboarding_step', { index: 31 })!.props).toEqual({});
  });
  it('sends nothing without a sink and cleaned events with one', () => {
    track('pdf_shared');
    const seen: unknown[] = [];
    setSink((e) => seen.push(e));
    track('food_logged', { source: 'barcode', description: 'Milk', grams: 250 });
    setSink(null);
    expect(seen).toEqual([{ name: 'food_logged', props: { source: 'barcode' } }]);
  });
});
