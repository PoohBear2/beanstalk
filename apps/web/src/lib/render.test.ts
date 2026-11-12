import { describe, expect, it } from 'vitest';
import { heightAtZ } from '@beanstalk/engine';
import { familyHtml, menarcheHtml, percentileHtml, predictorHtml, projectionHtml } from './render';

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('result text', () => {
  it('names the percentile and the median in both units', () => {
    const t = text(percentileHtml('male', 10, heightAtZ('male', 10, 0), 'cm'));
    expect(t).toContain('50th percentile');
    expect(t).toContain('Taller than about 50 in 100 boys this age.');
    expect(t).toMatch(/138\.\d cm \(4 ft 6\.\d in\)/);
  });
  it('adds the doctor note only below -2 SD', () => {
    expect(percentileHtml('female', 8, heightAtZ('female', 8, -2.2), 'cm')).toContain('class="note"');
    expect(percentileHtml('female', 8, heightAtZ('female', 8, -1.5), 'cm')).not.toContain('class="note"');
  });
  it('does not pretend to precision at the edges', () => {
    expect(text(percentileHtml('male', 10, 175, 'cm'))).toContain('Above the 99th percentile');
    expect(text(percentileHtml('male', 10, 110, 'cm'))).toContain('Below the 1st percentile');
  });
  it('shows the projection as a range, chosen unit first', () => {
    const cm = text(projectionHtml('male', 7, heightAtZ('male', 7, 0), 'cm'));
    expect(cm).toMatch(/\d+\.\d to \d+\.\d cm/);
    expect(cm).toContain('wide 90% range');
    expect(cm).not.toContain('wider at this age');
    const ft = text(projectionHtml('male', 13, heightAtZ('male', 13, 0), 'ftin'));
    expect(ft).toMatch(/5 ft [\d.]+ in to 6 ft [\d.]+ in/);
    expect(ft).toContain('wider at this age');
  });
  it('gives adults their own height, not a projection', () => {
    const t = text(projectionHtml('female', 19, 164, 'cm'));
    expect(t).toContain('Adult height');
    expect(t).toContain('164.0 cm');
    expect(t).not.toContain('percentile holds');
  });
  it('shows the family range and target', () => {
    const t = text(familyHtml('male', 165, 180, 'cm'));
    expect(t).toContain('170.5 to 187.5 cm');
    expect(t).toContain('Target: 179.0 cm');
  });
  it('asks for parents when missing and flags a projection far below the family', () => {
    const base = { sex: 'male' as const, ageYears: 9, heightCm: heightAtZ('male', 9, 0) };
    expect(text(predictorHtml({ ...base, motherCm: null, fatherCm: null }, 'cm'))).toContain('Add both parents');
    expect(text(predictorHtml({ ...base, motherCm: 165, fatherCm: null }, 'cm'))).toContain('Add the other parent');
    const usual = predictorHtml({ ...base, motherCm: 165, fatherCm: 178 }, 'cm');
    expect(usual).toContain('Mid-parental range');
    expect(usual).not.toContain('more than 10 cm');
    const far = predictorHtml({ ...base, heightCm: heightAtZ('male', 9, -1.5), motherCm: 175, fatherCm: 192 }, 'cm');
    expect(far).toContain('more than 10 cm');
  });
  it('always points to the app for the personal estimate and never prints one', () => {
    const t = predictorHtml({ sex: 'female', ageYears: 11, heightCm: 145, motherCm: 160, fatherCm: 175 }, 'cm');
    expect(t).toContain('In the app');
    expect(t).toContain('/khamis-roche-calculator/');
  });
  it('covers growth after a first period', () => {
    const t = text(menarcheHtml(12, 12.5, 152, 'cm'));
    expect(t).toContain('Expected growth left');
    expect(t).toContain('between 11 and 13');
    expect(text(menarcheHtml(10.5, 11, 145, 'cm'))).toContain('before age 11');
    expect(text(menarcheHtml(13.5, 14, 158, 'cm'))).toContain('after age 13');
    expect(text(menarcheHtml(12, 16.5, 162, 'cm'))).toContain('Little or none');
  });
});
