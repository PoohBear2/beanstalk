import { checkInDays, getSetting, migrate } from '@beanstalk/db';
import { describe, expect, it } from 'vitest';
import { memoryDb } from '../../../../../packages/db/test/nodeDb';
import { DEFAULT_LOOK, growth, lookKey, parseLook } from '@/features/buddy/buddy';
import type { Answers } from './flow';
import { parsePlan, parseReminders, planKey } from '@/features/habits/plan';
import { goalKey } from '@/features/insights/insights';
import { remindersFrom, saveAnswers } from './save';

const quiz: Answers = { who: 'self', sex: 'male', dob: '2012-05-01', heightCm: 160 };

describe('the bean picked in the quiz', () => {
  it('belongs to the new profile from the start, as a Sprout', async () => {
    const db = memoryDb(); await migrate(db);
    const id = await saveAnswers(db, { ...quiz, bean: 'lilac' }, '2026-11-13T09:00:00');
    expect(parseLook(await getSetting(db, lookKey(id)))).toEqual({ ...DEFAULT_LOOK, bean: 'lilac', seen: 1 });
    expect(growth((await checkInDays(db, id)).length).name).toBe('Sprout');
  });
  it('is the default when none was picked, and each profile keeps its own', async () => {
    const db = memoryDb(); await migrate(db);
    const a = await saveAnswers(db, quiz, '2026-11-13T09:00:00');
    const b = await saveAnswers(db, { ...quiz, who: 'child', name: 'Sam', bean: 'cocoa' }, '2026-11-13T09:05:00');
    expect(parseLook(await getSetting(db, lookKey(a))).bean).toBe(DEFAULT_LOOK.bean);
    expect(parseLook(await getSetting(db, lookKey(b))).bean).toBe('cocoa');
  });
});

describe('what was set up in the quiz is the app\'s state from the first screen', () => {
  const setup: Answers = { ...quiz, beanName: '  Stretch ', habits: ['sleep', 'posture'], bedtime: '21:30', wake: '06:30', checkInTime: '18:00', measureEvery: 3, measureTime: '08:00', notify: true, goalCm: 180 };
  it('saves the bean name, the plan, food logging, the reminders and the goal', async () => {
    const db = memoryDb(); await migrate(db);
    const id = await saveAnswers(db, setup, '2026-11-13T09:00:00');
    expect(parseLook(await getSetting(db, lookKey(id))).name).toBe('Stretch');
    expect(parsePlan(await getSetting(db, planKey(id)), 14)).toEqual({ habits: ['sleep', 'posture'], bedtime: '21:30', wake: '06:30' });
    expect(await getSetting(db, `food_paused_${id}`)).toBe('1'); // food logging was not picked
    expect(parseReminders(await getSetting(db, 'reminders'))).toEqual({ checkIn: '18:00', measure: true, measureEvery: 3, measureTime: '08:00' });
    expect(await getSetting(db, goalKey(id))).toBe('180');
  });
  it('with nothing changed, saves the defaults for the age with food logging on', async () => {
    const db = memoryDb(); await migrate(db);
    const id = await saveAnswers(db, quiz, '2026-11-13T09:00:00');
    expect(parseLook(await getSetting(db, lookKey(id))).name).toBe(DEFAULT_LOOK.name);
    expect(parsePlan(await getSetting(db, planKey(id)), 14).habits).toHaveLength(6);
    expect(await getSetting(db, `food_paused_${id}`)).toBe('0');
  });
  it('turns no reminder on without permission, and keeps ones already set', () => {
    expect(remindersFrom({ ...setup, notify: false }, {})).toEqual({ checkIn: undefined, measure: undefined, measureEvery: 3, measureTime: '08:00' });
    expect(remindersFrom({ ...setup, notify: undefined }, { checkIn: '20:00', measure: true, bedtime: '22:00' })).toMatchObject({ checkIn: '20:00', measure: true, bedtime: '22:00' });
  });
});
