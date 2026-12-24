import { migrate, getParentHeights, listMeasurements, listProfiles, getSetting } from '@beanstalk/db';
import { describe, expect, it } from 'vitest';
import { memoryDb } from '../../../../../packages/db/test/nodeDb';
import { growthView } from '@/features/growth/profileInput';
import { goalKey, parseGoal } from '@/features/insights/insights';
import { formatHeight, formatRange } from '@/state/units';
import type { Answers } from './flow';
import { saveAnswers } from './save';
import { defaultPlan } from '@/features/habits/plan';
import { basisWords, buildingSteps, calculatorContrast, includedLines, nextThreeMonths, planBasis, planSummary, priceLine, sleepLine, subjectOf, teaser, termsLine } from './teaser';

const now = '2026-11-12T09:00:00';
const teen: Answers = { who: 'self', dob: '2012-05-01', sex: 'male', heightCm: 165, weightKg: 52, mother: { cm: 163, source: 'reported' }, father: { cm: 178, source: 'reported' }, puberty: 'in_progress', goalCm: 195 };

/** The quiz saved, then read back the way the building step and the paywall read it. */
async function afterQuiz(a: Answers) {
  const db = memoryDb(); await migrate(db);
  const id = await saveAnswers(db, a, now);
  const profile = (await listProfiles(db)).find((p) => p.id === id)!;
  const view = growthView(profile, await getParentHeights(db, id), await listMeasurements(db, id), now.slice(0, 10));
  return { profile, view, goal: parseGoal(await getSetting(db, goalKey(id))) };
}

describe('what the quiz answers drive', () => {
  it('the building steps name the real method for these answers', async () => {
    const { profile, view } = await afterQuiz(teen);
    expect(buildingSteps(subjectOf(profile), profile.sex, view.input, view.prediction?.method)).toEqual([
      'Placing you on the CDC chart for boys', "Applying Khamis-Roche with both parents' heights", 'Working out the range',
    ]);
    const girl = await afterQuiz({ ...teen, who: 'child', name: 'Sam', sex: 'female', mother: { cm: null, source: 'reported' } });
    expect(buildingSteps(subjectOf(girl.profile), girl.profile.sex, girl.view.input, girl.view.prediction?.method)).toEqual([
      'Placing Sam on the CDC chart for girls', "Following Sam's growth curve and a parent's height", 'Working out the range',
    ]);
  });

  it('the teaser reflects the person and what they entered', async () => {
    const { profile, view } = await afterQuiz(teen);
    const t = teaser(subjectOf(profile), profile.sex, view, 'cm');
    expect(t.ready).toBe(true);
    expect(t.headline).toBe('Your estimate is ready');
    expect(t.today).toMatch(/^165 cm today · \d+(st|nd|rd|th) percentile$/);
    expect(t.basis).toBe("Worked out from age 14, height, weight, both parents' heights and puberty stage.");
    expect(t.method).toBe('Khamis-Roche method');

    const child = await afterQuiz({ ...teen, who: 'child', name: 'Sam' });
    expect(teaser(subjectOf(child.profile), child.profile.sex, child.view, 'in').headline).toBe("Sam's estimate is ready");
    expect(teaser(subjectOf(child.profile), child.profile.sex, child.view, 'in').today).toMatch(/^5′5″ today/);
  });

  it('the teaser never shows the estimate itself', async () => {
    for (const a of [teen, { ...teen, sex: 'female' as const, dob: '2016-05-01', heightCm: 128, weightKg: 26, puberty: 'not_started' as const }, { ...teen, mother: { cm: null, source: 'reported' as const } }]) {
      const { profile, view, goal } = await afterQuiz(a);
      const p = view.prediction!;
      for (const unit of ['cm', 'in'] as const) {
        const t = teaser(subjectOf(profile), profile.sex, view, unit);
        const shown = [t.headline, t.today, t.basis, t.method, ...includedLines(subjectOf(profile), goal, unit), ...buildingSteps(subjectOf(profile), profile.sex, view.input, p.method)].join(' | ');
        // Numbers the person typed in themselves may be shown: the goal, and today's height (which the
        // bottom of a range can equal, since nobody ends up shorter than they are now).
        const typed = [formatHeight(goal ?? 0, unit), formatHeight(a.heightCm!, unit)];
        expect(shown).not.toContain(formatHeight(p.pointCm, unit));
        expect(shown).not.toContain(formatHeight(p.highCm, unit));
        expect(shown).not.toContain(formatRange(p.lowCm, p.highCm, unit));
        if (!typed.includes(formatHeight(p.lowCm, unit))) expect(shown).not.toContain(formatHeight(p.lowCm, unit));
      }
    }
  });

  it('says what a profile with no measurement gets instead of a ready estimate', () => {
    const t = teaser({ child: false, name: '' }, 'male', { input: null, prediction: null }, 'cm');
    expect(t).toEqual({ ready: false, headline: 'Track your growth', today: null, basis: null, method: null });
  });

  it('lists the inputs in plain words', () => {
    expect(basisWords({ sex: 'male', ageYears: 9.4, heightCm: 135 })).toBe('age 9 and height');
    expect(basisWords({ sex: 'female', ageYears: 1.5, heightCm: 80, father: { cm: 180, source: 'measured' } })).toBe("18 months old, height and father's height");
  });

  it('the goal from the quiz is saved once and shows on the paywall', async () => {
    const { profile, goal } = await afterQuiz(teen);
    expect(goal).toBe(195);
    expect(includedLines(subjectOf(profile), goal, 'cm', defaultPlan(14), 14)).toEqual(['Your adult-height range', 'How likely 195 cm is', 'A new estimate every measure day', 'Your daily plan: sleep 22:00–07:00, 60 active minutes, 3 routines, food log', 'Growth PDF for the doctor']);
    expect(includedLines({ child: true, name: 'Sam' }, null, 'cm')[0]).toBe("Sam's adult-height range");
  });
});

describe('why it is worth it, in the person\'s own terms', () => {
  const sam = { child: true, name: 'Sam' };
  const me = { child: false, name: '' };
  it('sets a one-off calculator against tracking, without promising growth', () => {
    expect(calculatorContrast(sam)).toEqual({ calculator: 'A calculator gives one number, once.', beanstalk: "Beanstalk adds a point every measure day and works Sam's estimate out again as Sam grows." });
    expect(calculatorContrast(me).beanstalk).toBe('Beanstalk adds a point every measure day and works your estimate out again as you grow.');
    expect(calculatorContrast(me, false).beanstalk).not.toMatch(/grow/);
  });
  it('says what the plan is built from: the age and the times chosen', () => {
    expect(planBasis(me, 14.5, defaultPlan(14))).toBe('Built for age 14: 8–10 hours of sleep and 60 active minutes a day. For health; nothing here adds height.');
    expect(planBasis(sam, 14.5, { ...defaultPlan(14), habits: ['food'] })).toBe('Built for Sam at age 14.');
    expect(sleepLine(14.5, { bedtime: '22:30', wake: '07:00' })).toBe('8.5 h a night · the range for age 14 is 8–10 hours');
    expect(planSummary({ habits: ['sleep', 'posture'], bedtime: '21:00', wake: '06:30' }, 14)).toBe('sleep 21:00–06:30, 1 routine');
  });
  it('lays out the next three months from the app\'s own rules', () => {
    expect(nextThreeMonths(sam, 'Stretch', '2026-11-12', 1, '2026-11-12')).toEqual([
      '3 measure days: Dec 12, Jan 12, 2027, Feb 12, 2027',
      "Sam's estimate worked out again after each one",
      'A growth curve with 4 points instead of 1',
      'Stretch grown from a Sprout to a Beanstalk, with 60 check-in days',
    ]);
    expect(nextThreeMonths(me, 'Beanie', '2026-11-12', 3, '2026-11-12').slice(0, 3)).toEqual(['1 measure day: Feb 12, 2027', 'Your estimate worked out again after each one', 'A growth curve with 2 points instead of 1']);
  });
  it('never says or hints that anything adds height', () => {
    const all = [...Object.values(calculatorContrast(sam)), ...Object.values(calculatorContrast(me, false)), planBasis(me, 14, defaultPlan(14)), sleepLine(14, defaultPlan(14)), ...nextThreeMonths(me, 'Beanie', '2026-11-12', 1, '2026-11-12'), ...includedLines(me, 180, 'cm', defaultPlan(14), 14)].join(' ');
    expect(all).not.toMatch(/taller|increase|boost|maximi[sz]e|guarantee|\d+\s?%|\bstud(y|ies)\b|users|rated|reviews?/i);
  });
});

describe('price wording', () => {
  const yearly = { price: '$19.99', period: 'year' as const };
  const weekly = { price: '2,99 €', period: 'week' as const };
  it('states the store price with its billing period', () => {
    expect(priceLine(yearly)).toBe('$19.99 per year');
    expect(termsLine(yearly)).toBe('$19.99 per year. Renews until you cancel.');
    expect(termsLine(weekly)).toBe('2,99 € per week. Renews until you cancel.');
  });
});
