import { predictAdultHeight, type PredictInput } from '@beanstalk/engine';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, EMPTY_STATS, earnedCount, evaluate, nextUp } from './achievements';
import { chanceInTen, chanceOfReaching, chanceWord, gainOver, gainSinceStart, parseGoal, percentGrown, whatIf } from './insights';
import { level, sleepWeek, weekPlan, TASKS_PER_DAY } from './plan';

const input: PredictInput = { sex: 'male', ageYears: 13, heightCm: 156, weightKg: 46, mother: { cm: 165, source: 'measured' }, father: { cm: 180, source: 'measured' }, puberty: 'in_progress' };
const p = predictAdultHeight(input)!;

describe('insights', () => {
  it('reads how much is grown and the chance of a goal off the range', () => {
    expect(percentGrown(156, p)).toBeGreaterThan(80);
    expect(percentGrown(300, p)).toBe(100);
    expect(chanceOfReaching(150, 156, p)).toBe(1);
    expect(chanceOfReaching(p.pointCm, 156, p)).toBeCloseTo(0.5, 5);
    expect(chanceOfReaching(p.highCm, 156, p)).toBeCloseTo(0.05, 2);
    expect(chanceOfReaching(p.lowCm, 156, p)).toBeCloseTo(0.95, 2);
    expect(chanceOfReaching(p.highCm + 30, 156, p)).toBeLessThan(0.001);
  });
  it('a settled adult height is yes or no', () => {
    const adult = { ...p, lowCm: 175, pointCm: 175, highCm: 175 };
    expect(chanceOfReaching(180, 175, adult)).toBe(0);
    expect(chanceOfReaching(175, 174, adult)).toBe(1);
  });
  it('words a chance without false precision', () => {
    expect(chanceWord(0.9)).toBe('Very likely');
    expect(chanceWord(0.5)).toBe('Could go either way');
    expect(chanceWord(0.01)).toBe('Very unlikely');
    for (let c = 0; c <= 1; c += 0.01) expect(chanceWord(c) === 'Very unlikely').toBe(chanceInTen(c) === 'less than 1 in 10');
    expect(chanceInTen(1)).toBe('10 in 10');
    expect(chanceInTen(0.97)).toBe('more than 9 in 10');
    expect(chanceInTen(0.52)).toBe('about 5 in 10');
    expect(chanceInTen(0.02)).toBe('less than 1 in 10');
  });
  it('measures gains between measurements', () => {
    const pts = [{ ageYears: 12, heightCm: 150 }, { ageYears: 12.5, heightCm: 153 }, { ageYears: 13, heightCm: 156 }];
    expect(gainSinceStart(pts)).toBe(6);
    expect(gainSinceStart(pts.slice(0, 1))).toBeNull();
    expect(gainOver(pts, 0.5)).toBe(3);
    expect(gainOver(pts, 5)).toBeNull();
  });
  it('what-if moves the estimate with the inputs and stores nothing', () => {
    expect(whatIf(input, {})!.pointCm).toBeCloseTo(p.pointCm, 6);
    expect(whatIf(input, { heightCm: 162 })!.pointCm).toBeGreaterThan(p.pointCm);
    expect(whatIf(input, { fatherCm: 170 })!.pointCm).toBeLessThan(p.pointCm);
    expect(input.heightCm).toBe(156);
  });
  it('works with no parent heights and for a grown adult', () => {
    const alone: PredictInput = { ...input, mother: undefined, father: undefined };
    const base = predictAdultHeight(alone);
    expect(base).not.toBeNull();
    if (base) {
      expect(whatIf(alone, { heightCm: 160 })!.pointCm).toBeGreaterThan(base.pointCm);
      expect(chanceOfReaching(base.pointCm, alone.heightCm, base)).toBeCloseTo(0.5, 5);
    }
    const adult = predictAdultHeight({ ...input, ageYears: 25, heightCm: 178, puberty: 'mostly_done' });
    expect(adult).not.toBeNull();
    if (adult) {
      expect(percentGrown(178, adult)).toBeGreaterThan(99);
      expect(chanceOfReaching(190, 178, adult)).toBeLessThan(0.01);
      expect(chanceOfReaching(170, 178, adult)).toBe(1);
    }
  });
  it('parses a stored goal', () => {
    expect(parseGoal('180')).toBe(180);
    expect(parseGoal(null)).toBeNull();
    expect(parseGoal('9000')).toBeNull();
  });
});

describe('plan', () => {
  it('counts the week ending today', () => {
    const w = weekPlan('2026-11-15', { sleepDays: ['2026-11-15', '2026-11-01'], activeDays: ['2026-11-14'], routines: [{ day: '2026-11-15', routineId: 'posture' }, { day: '2026-11-15', routineId: 'jumps' }, { day: '2026-11-09', routineId: 'jumps' }] });
    expect(w.days.map((d) => d.day)).toEqual(['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15']);
    expect(w.days[6]!.done).toBe(3);
    expect(w.done).toBe(5);
    expect(w.total).toBe(7 * TASKS_PER_DAY);
  });
  it('levels up every ten routines', () => {
    expect(level(0)).toEqual({ level: 1, into: 0, size: 10 });
    expect(level(24)).toEqual({ level: 3, into: 4, size: 10 });
  });
  it('sums a sleep week and its run', () => {
    const rows = [{ day: '2026-11-12', hours: 9 }, { day: '2026-11-13', hours: 7 }, { day: '2026-11-14', hours: 8.5 }];
    const w = sleepWeek('2026-11-15', rows, { minHours: 8, maxHours: 10 });
    expect(w.logged).toBe(3);
    expect(w.totalHours).toBe(24.5);
    expect(w.goalHours).toBe(56);
    expect(w.inRange).toBe(2);
    expect(w.streak).toBe(3);
    expect(sleepWeek('2026-11-17', rows, null).streak).toBe(0);
  });
});

describe('achievements', () => {
  it('has unique ids and nothing earned from nothing', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(earnedCount(EMPTY_STATS)).toBe(0);
  });
  it('earns by count and points at the nearest one', () => {
    const s = { ...EMPTY_STATS, checkInDays: 7, routinesDone: 9, goalSet: true };
    const earned = evaluate(s).filter((e) => e.earned).map((e) => e.a.id);
    expect(earned).toEqual(expect.arrayContaining(['checkin_1', 'checkin_7', 'routine_1', 'goal']));
    expect(earned).not.toContain('checkin_30');
    expect(nextUp(s)?.a.id).toBe('routine_10');
  });
});
