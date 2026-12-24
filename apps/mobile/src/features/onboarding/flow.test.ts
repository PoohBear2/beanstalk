import { describe, expect, it } from 'vitest';
import { blockedByAge, canContinue, planSoFar, predictionSoFar, PREVIEW_STEPS, SETUP_STEPS, steps, toPredictInput, uncertaintyLeft, validDob, type Answers } from './flow';

const today = '2026-11-12';
const teen: Answers = { who: 'self', dob: '2012-05-01', sex: 'male', heightCm: 165, weightKg: 52, mother: { cm: 163, source: 'reported' }, father: { cm: 178, source: 'reported' }, puberty: 'in_progress' };

describe('onboarding flow', () => {
  it('asks a name only for a child and the period question only for girls past the start of puberty', () => {
    expect(steps({ who: 'self' })).not.toContain('name');
    expect(steps({ who: 'child' })).toContain('name');
    expect(steps(teen)).not.toContain('period');
    expect(steps({ ...teen, sex: 'female', puberty: 'not_started' })).not.toContain('period');
    expect(steps({ ...teen, sex: 'female', puberty: 'in_progress' })).toContain('period');
  });

  it('goes from the numbers, to setting up the app, with a preview after each half', () => {
    expect(steps(teen)).toEqual(['who', 'bean', 'birth', 'sex', 'height', 'weight', 'mother', 'father', 'puberty', 'chart', 'plan', 'sleep', 'measure', 'goal', 'today']);
    expect(steps({ ...teen, who: 'child', sex: 'female' }).length).toBe(17);
    for (const s of [...PREVIEW_STEPS, ...SETUP_STEPS]) expect(steps(teen)).toContain(s);
    expect(steps(teen).at(-1)).toBe('today'); // the last thing before the estimate is built is their own Today tab
  });

  it('asks about the usual night only when sleep is in the plan, and needs one habit', () => {
    expect(steps({ ...teen, habits: ['activity', 'food'] })).not.toContain('sleep');
    expect(canContinue('plan', teen, today)).toBe(true);
    expect(canContinue('plan', { ...teen, habits: [] }, today)).toBe(false);
  });

  it('starts the plan from the age and keeps what was changed', () => {
    expect(planSoFar(teen, today)).toEqual({ habits: ['sleep', 'activity', 'posture', 'jumps', 'strength', 'food'], bedtime: '22:00', wake: '07:00' });
    expect(planSoFar({ ...teen, dob: '2018-05-01' }, today).bedtime).toBe('20:30'); // age 8: 9–12 hours
    expect(planSoFar({ ...teen, habits: ['food', 'sleep'], bedtime: '23:00' }, today)).toEqual({ habits: ['sleep', 'food'], bedtime: '23:00', wake: '07:00' });
  });

  it('validates birth dates', () => {
    expect(validDob('2012-05-01', today)).toBe(true);
    expect(validDob('2012-02-30', today)).toBe(false);
    expect(validDob('2027-01-01', today)).toBe(false);
    expect(validDob('1900-01-01', today)).toBe(false);
    expect(validDob('12-05-01', today)).toBe(false);
    expect(validDob(undefined, today)).toBe(false);
  });

  it('turns away under-13s setting up for themselves, but lets a parent add any child', () => {
    expect(blockedByAge({ who: 'self', dob: '2014-06-01' }, today)).toBe(true);
    expect(canContinue('birth', { who: 'self', dob: '2014-06-01' }, today)).toBe(false);
    expect(blockedByAge({ who: 'self', dob: '2013-11-12' }, today)).toBe(false); // 13 today
    expect(blockedByAge({ who: 'self', dob: '2013-11-13' }, today)).toBe(true); // 13 tomorrow
    expect(canContinue('birth', { who: 'child', dob: '2019-06-01' }, today)).toBe(true);
  });

  it('needs a sane value on each step; a parent height may be "I don\'t know"', () => {
    expect(canContinue('height', { heightCm: 165 }, today)).toBe(true);
    expect(canContinue('height', { heightCm: 16.5 }, today)).toBe(false);
    expect(canContinue('weight', {}, today)).toBe(false);
    expect(canContinue('mother', {}, today)).toBe(false);
    expect(canContinue('mother', { mother: { cm: null, source: 'reported' } }, today)).toBe(true);
    expect(canContinue('mother', { mother: { cm: 90, source: 'reported' } }, today)).toBe(false);
    expect(canContinue('period', { hadPeriod: false }, today)).toBe(true);
    expect(canContinue('period', { hadPeriod: true }, today)).toBe(false);
    expect(canContinue('period', { hadPeriod: true, periodAgeYears: 12 }, today)).toBe(true);
    expect(canContinue('name', { name: '  ' }, today)).toBe(false);
  });

  it('builds the engine input, dropping unknown parents and non-applicable periods', () => {
    expect(toPredictInput({ sex: 'male' }, today)).toBeNull();
    const input = toPredictInput({ ...teen, mother: { cm: null, source: 'reported' } }, today)!;
    expect(input.mother).toBeUndefined();
    expect(input.father).toEqual({ cm: 178, source: 'reported' });
    expect(input.ageYears).toBeCloseTo(14.53, 1);
    expect(toPredictInput({ ...teen, hadPeriod: true, periodAgeYears: 12 }, today)!.menarcheAgeYears).toBeUndefined(); // boy
    expect(toPredictInput({ ...teen, sex: 'female', hadPeriod: true, periodAgeYears: 12 }, today)!.menarcheAgeYears).toBe(12);
  });

  it('uses the personal method once weight and both parents are in', () => {
    expect(predictionSoFar({ sex: 'male', dob: '2012-05-01', heightCm: 165 }, today)!.method).toBe('percentile-projection');
    expect(predictionSoFar(teen, today)!.method).toBe('khamis-roche');
  });

  it('uncertainty shrinks as answers arrive and never reveals a height', () => {
    const none = uncertaintyLeft({ sex: 'male' }, today);
    const withHeight = uncertaintyLeft({ sex: 'male', dob: '2012-05-01', heightCm: 165 }, today);
    const full = uncertaintyLeft({ ...teen, puberty: 'not_started' }, today);
    expect(none).toBe(1);
    expect(withHeight).toBeLessThan(none);
    expect(full).toBeLessThan(withHeight);
    expect(full).toBeGreaterThan(0);
  });
});
