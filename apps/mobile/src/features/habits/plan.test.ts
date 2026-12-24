import { describe, expect, it } from 'vitest';
import { weekPlan } from '@/features/insights/plan';
import { activeGoalMinutes, defaultPlan, habitLabel, measureDaysWithin, measureDue, nextMeasureDay, parsePlan, parseReminders, planHours, planLines, planTasks, shiftClock, sleepRangeWords, upcomingMeasureDays } from './plan';

describe('daily plan', () => {
  it('defaults to every habit and a bedtime inside the sleep range for the age', () => {
    expect(defaultPlan(14)).toEqual({ habits: ['sleep', 'activity', 'posture', 'jumps', 'strength', 'food'], bedtime: '22:00', wake: '07:00' });
    expect(planHours(defaultPlan(14))).toBe(9);
    expect(planHours(defaultPlan(8))).toBe(10.5);
    expect(planHours(defaultPlan(30))).toBe(8);
  });
  it('reads back what was saved and survives nonsense', () => {
    expect(parsePlan(JSON.stringify({ habits: ['food', 'sleep', 'flying'], bedtime: '21:30', wake: '25:00' }), 14)).toEqual({ habits: ['sleep', 'food'], bedtime: '21:30', wake: '07:00' });
    expect(parsePlan('not json', 14)).toEqual(defaultPlan(14));
    expect(parsePlan(null, 14)).toEqual(defaultPlan(14));
    expect(parsePlan(JSON.stringify({ habits: [] }), 14).habits).toEqual([]);
  });
  it('moves a time by half hours across midnight', () => {
    expect(shiftClock('23:30', 1)).toBe('00:00');
    expect(shiftClock('00:00', -1)).toBe('23:30');
  });
  it('words the plan with the targets for the age', () => {
    expect(planLines({ habits: ['sleep', 'activity', 'posture', 'food'], bedtime: '22:30', wake: '07:00' }, 14)).toEqual(['Sleep 22:30–07:00 · 8.5 h', '60 active minutes', 'Posture reset · 5 min', 'Food log, no calories']);
    expect(activeGoalMinutes(30)).toBe(30);
    expect(sleepRangeWords(14)).toBe('8–10 hours');
    expect(sleepRangeWords(30)).toBe('7+ hours');
    expect(habitLabel('jumps')).toBe('Bone-building jumps');
  });
  it('the week on the Today tab counts only the habits in the plan', () => {
    const logs = { sleepDays: ['2026-11-15'], activeDays: ['2026-11-15'], routines: [{ day: '2026-11-15', routineId: 'posture' }, { day: '2026-11-15', routineId: 'jumps' }] };
    const w = weekPlan('2026-11-15', logs, planTasks({ habits: ['sleep', 'posture'] }));
    expect(w.days[6]).toMatchObject({ done: 2, total: 2 });
    expect(w.total).toBe(14);
    expect(weekPlan('2026-11-15', logs, planTasks({ habits: ['food'] })).fraction).toBe(0);
  });
});

describe('measure day rhythm', () => {
  it('comes round monthly or every three months, clamped to the month', () => {
    expect(nextMeasureDay('2026-11-12', 1)).toBe('2026-12-12');
    expect(nextMeasureDay('2026-11-30', 3)).toBe('2027-02-28');
    expect(upcomingMeasureDays('2026-11-12', 1, 3)).toEqual(['2026-12-12', '2027-01-12', '2027-02-12']);
    expect(measureDaysWithin('2026-11-12', 1, 3)).toHaveLength(3);
    expect(measureDaysWithin('2026-11-12', 3, 3)).toEqual(['2027-02-12']);
  });
  it('is due with no measurement, and on or after the day', () => {
    expect(measureDue(null, '2026-11-12', 3)).toBe(true);
    expect(measureDue('2026-11-12', '2026-12-12', 1)).toBe(true);
    expect(measureDue('2026-11-12', '2026-12-12', 3)).toBe(false);
    expect(measureDue('2026-11-12', '2027-02-12', 3)).toBe(true);
  });
  it('reads saved reminders, old ones included', () => {
    expect(parseReminders('{"checkIn":"18:00","measure":true}')).toEqual({ checkIn: '18:00', measure: true });
    expect(parseReminders('oops')).toEqual({});
    expect(parseReminders(null)).toEqual({});
  });
});
