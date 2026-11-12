import { describe, expect, it } from 'vitest';
import { predictAdultHeight } from '../src/predict';
import { remainingAfterMenarche } from '../src/menarche';
import { correctedParentCm, midParentalTarget } from '../src/parents';
import { PUBLISHED } from '../src/assumptions';
import type { PredictInput } from '../src/types';

const measured = (cm: number) => ({ cm, source: 'measured' as const });
const reported = (cm: number) => ({ cm, source: 'reported' as const });
const boy10: PredictInput = { sex: 'male', ageYears: 10, heightCm: 138.5, weightKg: 32, mother: measured(163), father: measured(177), puberty: 'not_started' };
const width = (p: { lowCm: number; highCm: number }) => p.highCm - p.lowCm;

describe('predictAdultHeight', () => {
  it('uses Khamis-Roche for a 4-17.5 year old with weight and both parents', () => {
    const p = predictAdultHeight(boy10)!;
    expect(p.method).toBe('khamis-roche');
    expect(p.pointCm).toBeGreaterThan(165);
    expect(p.pointCm).toBeLessThan(190);
    expect(width(p)).toBeCloseTo(2 * PUBLISHED.krHalfWidth90Cm.male, 6);
    expect(p.percentileNow).toBeGreaterThan(40);
    expect(p.percentileNow).toBeLessThan(60);
    expect(p.midParental!.targetCm).toBeCloseTo(176.5, 6);
  });

  it('gives girls the narrower published range', () => {
    const p = predictAdultHeight({ ...boy10, sex: 'female', heightCm: 138, puberty: 'not_started' })!;
    expect(width(p)).toBeCloseTo(2 * PUBLISHED.krHalfWidth90Cm.female, 6);
  });

  it('widens the range in puberty and when puberty is unknown at a likely age', () => {
    const calm = predictAdultHeight(boy10)!;
    const inPuberty = predictAdultHeight({ ...boy10, puberty: 'in_progress' })!;
    expect(width(inPuberty)).toBeGreaterThan(width(calm));
    expect(inPuberty.notes).toContain('in_puberty_wider');
    expect(inPuberty.pointCm).toBeCloseTo(calm.pointCm, 9); // puberty never moves the estimate
    const unknown13 = predictAdultHeight({ ...boy10, ageYears: 13, heightCm: 156, weightKg: 45, puberty: undefined })!;
    expect(unknown13.notes).toContain('in_puberty_wider');
  });

  it('corrects and widens for parent heights told from memory', () => {
    const exact = predictAdultHeight(boy10)!;
    const told = predictAdultHeight({ ...boy10, mother: reported(163), father: reported(177) })!;
    expect(told.notes).toContain('parents_reported');
    expect(width(told)).toBeGreaterThan(width(exact));
    expect(told.pointCm).toBeLessThan(exact.pointCm); // people overstate their height
    expect(correctedParentCm('father', reported(177.8))).toBeCloseTo(2.54 * (2.316 + 0.955 * 70), 6);
    expect(correctedParentCm('father', measured(177.8))).toBe(177.8);
  });

  it('falls back to the CDC percentile projection without parents or weight, with a wider range', () => {
    const p = predictAdultHeight({ sex: 'male', ageYears: 10, heightCm: 138.5 })!;
    expect(p.method).toBe('percentile-projection');
    expect(p.notes).toContain('parents_missing');
    expect(width(p)).toBeGreaterThan(2 * PUBLISHED.krHalfWidth90Cm.male);
    expect(p.pointCm).toBeGreaterThan(172);
    expect(p.pointCm).toBeLessThan(181); // a median 10-year-old projects to about the median man
  });

  it('uses the projection for ages 2-4 and the mid-parental target under 2', () => {
    expect(predictAdultHeight({ sex: 'female', ageYears: 3, heightCm: 94, weightKg: 14, mother: measured(163), father: measured(177) })!.method).toBe('percentile-projection');
    const baby = predictAdultHeight({ sex: 'female', ageYears: 1, heightCm: 74, mother: measured(163), father: measured(177) })!;
    expect(baby.method).toBe('mid-parental');
    expect(baby.pointCm).toBeCloseTo(163.5, 6);
    expect(predictAdultHeight({ sex: 'female', ageYears: 1, heightCm: 74 })).toBeNull();
  });

  it('Tanner target: (mother + father +/- 13) / 2, +/- 8.5', () => {
    expect(midParentalTarget('male', 160, 180)).toEqual({ targetCm: 176.5, lowCm: 168, highCm: 185 });
    expect(midParentalTarget('female', 160, 180).targetCm).toBe(163.5);
  });

  it('never predicts below current height', () => {
    const tall = predictAdultHeight({ ...boy10, ageYears: 16.5, heightCm: 196, weightKg: 80, puberty: 'mostly_done' })!;
    expect(tall.lowCm).toBeGreaterThanOrEqual(196);
    expect(tall.pointCm).toBeGreaterThanOrEqual(tall.lowCm);
    expect(tall.highCm).toBeGreaterThanOrEqual(tall.pointCm);
  });

  it('tightens the top of the range after a first period', () => {
    const girl: PredictInput = { sex: 'female', ageYears: 14.5, heightCm: 158, weightKg: 50, mother: measured(163), father: measured(177), puberty: 'mostly_done' };
    const open = predictAdultHeight(girl)!;
    const capped = predictAdultHeight({ ...girl, menarcheAgeYears: 12 })!;
    expect(capped.notes).toContain('menarche_cap');
    expect(capped.highCm).toBeLessThan(open.highCm);
    expect(capped.highCm).toBeGreaterThanOrEqual(capped.pointCm);
  });

  it('growth left after first period follows the published means', () => {
    expect(remainingAfterMenarche(12, 12).meanCm).toBeCloseTo(6.6, 6);
    expect(remainingAfterMenarche(10.5, 10.5).meanCm).toBeCloseTo(8.2, 6);
    expect(remainingAfterMenarche(13.5, 13.5).meanCm).toBeCloseTo(4.4, 6);
    expect(remainingAfterMenarche(12, 13).meanCm).toBeCloseTo(6.6 - 3.8, 6); // first-year gain 3.8
    expect(remainingAfterMenarche(12, 16).meanCm).toBe(0);
    expect(remainingAfterMenarche(12, 14).meanCm).toBeLessThan(remainingAfterMenarche(12, 13).meanCm);
  });

  it('tells adults the truth', () => {
    const woman = predictAdultHeight({ sex: 'female', ageYears: 19, heightCm: 165 })!;
    expect(woman.method).toBe('adult');
    expect(woman.pointCm).toBe(165);
    expect(woman.highCm - woman.lowCm).toBeLessThanOrEqual(1);
    const man18 = predictAdultHeight({ sex: 'male', ageYears: 18, heightCm: 175 })!;
    expect(man18.lowCm).toBe(175);
    expect(man18.pointCm - 175).toBeLessThanOrEqual(PUBLISHED.maleGainAfter18Cm);
    expect(man18.highCm - 175).toBeLessThan(5);
    const man25 = predictAdultHeight({ sex: 'male', ageYears: 25, heightCm: 175 })!;
    expect(man25.pointCm).toBe(175);
    const girlDone = predictAdultHeight({ sex: 'female', ageYears: 16.5, heightCm: 162, weightKg: 55, mother: measured(163), father: measured(177), menarcheAgeYears: 12 })!;
    expect(girlDone.method).toBe('adult');
    expect(girlDone.notes).toContain('at_adult_height');
  });

  it('is stable across the half-year coefficient rows (no jumps as a child ages a day)', () => {
    for (const age of [6.5, 10, 13.5]) {
      const a = predictAdultHeight({ ...boy10, ageYears: age - 0.003 })!.pointCm;
      const b = predictAdultHeight({ ...boy10, ageYears: age + 0.003 })!.pointCm;
      expect(Math.abs(a - b)).toBeLessThan(0.2);
    }
  });
});
