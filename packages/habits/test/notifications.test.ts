import { describe, expect, it } from 'vitest';
import { planNotifications, type PlanInput } from '../src/notifications';
import { PUBLISHED } from '../src/assumptions';

const all: PlanInput = {
  reminders: {
    checkIn: { time: '19:00' },
    windDown: { bedtime: '22:30' },
    measureDay: { nextDate: '2025-03-15', time: '09:00' },
    foodReview: { time: '20:15' },
  },
  now: '2025-03-10T12:00',
  daysAhead: 30,
};
const byKind = (input: PlanInput, kind: string) => planNotifications(input).filter((n) => n.kind === kind);

describe('planNotifications', () => {
  it('plans one repeating notification per reminder', () => {
    expect(planNotifications(all)).toEqual([
      { id: 'check_in:daily:19:00', fireAt: '2025-03-10T19:00:00', kind: 'check_in', repeats: 'daily' },
      { id: 'food_review:daily:20:15', fireAt: '2025-03-10T20:15:00', kind: 'food_review', repeats: 'daily' },
      { id: 'wind_down:daily:22:00', fireAt: '2025-03-10T22:00:00', kind: 'wind_down', repeats: 'daily' },
      { id: 'measure_day:monthly:15:09:00', fireAt: '2025-03-15T09:00:00', kind: 'measure_day', repeats: 'monthly' },
    ]);
  });

  it('plans nothing when nothing is enabled', () => {
    expect(planNotifications({ reminders: {}, now: '2025-03-10T12:00', daysAhead: 30 })).toEqual([]);
  });

  it('never schedules in the past: a time already gone today starts tomorrow', () => {
    const late = { ...all, now: '2025-03-10T19:00' };
    expect(byKind(late, 'check_in')[0]!.fireAt).toBe('2025-03-11T19:00:00');
    expect(byKind(late, 'food_review')[0]!.fireAt).toBe('2025-03-10T20:15:00');
    for (const now of ['2025-03-10', '2025-03-10T23:59', '2025-12-31T23:59:30', '2025-03-15T09:00', '2025-04-20T10:00']) {
      for (const n of planNotifications({ ...all, now })) expect(n.fireAt > (now.length === 10 ? `${now}T00:00:00` : now)).toBe(true);
    }
  });

  it('rolls over a month and a year end', () => {
    expect(byKind({ ...all, now: '2025-12-31T23:00' }, 'check_in')[0]!.fireAt).toBe('2026-01-01T19:00:00');
    expect(byKind({ ...all, now: '2024-02-28T23:00' }, 'check_in')[0]!.fireAt).toBe('2024-02-29T19:00:00');
  });

  it('puts the wind-down before bedtime, also back across midnight', () => {
    const r = (bedtime: string, leadMinutes?: number) =>
      planNotifications({ reminders: { windDown: { bedtime, leadMinutes } }, now: '2025-03-10T12:00', daysAhead: 7 })[0]!;
    expect(r('22:30', 45)).toMatchObject({ id: 'wind_down:daily:21:45', fireAt: '2025-03-10T21:45:00' });
    expect(r('00:15')).toMatchObject({ id: 'wind_down:daily:23:45', fireAt: '2025-03-10T23:45:00' });
    expect(r('22:30', 0)).toMatchObject({ id: 'wind_down:daily:22:30' });
  });

  it('moves the monthly measure day on once this month\'s has passed', () => {
    expect(byKind({ ...all, now: '2025-03-15T09:00' }, 'measure_day')[0]).toMatchObject({
      id: 'measure_day:monthly:15:09:00', fireAt: '2025-04-15T09:00:00', repeats: 'monthly',
    });
    expect(byKind({ ...all, now: '2025-12-20T09:00' }, 'measure_day')[0]!.fireAt).toBe('2026-01-15T09:00:00');
  });

  it('plans dated one-offs for a measure day on the 29th-31st, clamped to each month', () => {
    const input: PlanInput = { reminders: { measureDay: { nextDate: '2025-01-31', time: '09:00' } }, now: '2025-01-20T08:00', daysAhead: 100 };
    expect(planNotifications(input)).toEqual([
      { id: 'measure_day:once:2025-01-31T09:00', fireAt: '2025-01-31T09:00:00', kind: 'measure_day' },
      { id: 'measure_day:once:2025-02-28T09:00', fireAt: '2025-02-28T09:00:00', kind: 'measure_day' },
      { id: 'measure_day:once:2025-03-31T09:00', fireAt: '2025-03-31T09:00:00', kind: 'measure_day' },
      { id: 'measure_day:once:2025-04-30T09:00', fireAt: '2025-04-30T09:00:00', kind: 'measure_day' },
    ]);
  });

  it('always plans the next measure day even beyond the days ahead', () => {
    const input: PlanInput = { reminders: { measureDay: { nextDate: '2025-01-31', time: '09:00' } }, now: '2025-01-02T08:00', daysAhead: 3 };
    expect(planNotifications(input).map((n) => n.fireAt)).toEqual(['2025-01-31T09:00:00']);
  });

  it('is idempotent: the same input gives the same plan, and ids of repeating reminders hold from day to day', () => {
    expect(planNotifications(all)).toEqual(planNotifications(all));
    const ids = (now: string) => planNotifications({ ...all, now }).map((n) => n.id).sort();
    expect(ids('2025-03-11T08:00')).toEqual(ids('2025-03-10T12:00'));
    expect(ids('2025-07-02T23:00')).toEqual(ids('2025-03-10T12:00'));
  });

  it('gives a changed time a new id', () => {
    const moved = { ...all, reminders: { ...all.reminders, checkIn: { time: '18:30' } } };
    expect(byKind(moved, 'check_in')[0]!.id).toBe('check_in:daily:18:30');
  });

  it('has unique ids', () => {
    const plan = planNotifications({ ...all, reminders: { ...all.reminders, measureDay: { nextDate: '2025-03-31', time: '09:00' } }, daysAhead: 365 });
    expect(new Set(plan.map((n) => n.id)).size).toBe(plan.length);
  });

  it('never exceeds 64 pending, keeping the repeating ones and the soonest one-offs', () => {
    expect(PUBLISHED.iosPendingNotificationLimit).toBe(64);
    const plan = planNotifications({ ...all, reminders: { ...all.reminders, measureDay: { nextDate: '2025-03-31', time: '09:00' } }, daysAhead: 3650 });
    expect(plan.length).toBe(64);
    expect(plan.filter((n) => n.repeats === 'daily').length).toBe(3);
    const oneOffs = plan.filter((n) => !n.repeats).map((n) => n.fireAt);
    expect(oneOffs.length).toBe(61);
    expect(oneOffs[0]).toBe('2025-03-31T09:00:00');
    expect(oneOffs[60]).toBe('2030-03-31T09:00:00');
  });

  it('takes a lower limit and never a higher one', () => {
    const many = { ...all, reminders: { ...all.reminders, measureDay: { nextDate: '2025-03-31', time: '09:00' } }, daysAhead: 3650 };
    expect(planNotifications({ ...many, limit: 5 }).length).toBe(5);
    expect(planNotifications({ ...many, limit: 500 }).length).toBe(64);
    expect(planNotifications({ ...many, limit: 2 }).every((n) => n.repeats === 'daily')).toBe(true);
    expect(planNotifications({ ...many, limit: 0 })).toEqual([]);
  });

  it('is sorted by fire time', () => {
    const plan = planNotifications({ ...all, now: '2025-03-10T21:00' });
    const times = plan.map((n) => n.fireAt);
    expect(times).toEqual([...times].sort());
  });

  it('carries no copy text', () => {
    for (const n of planNotifications(all)) expect(Object.keys(n).sort()).toEqual(['fireAt', 'id', 'kind', 'repeats']);
  });

  it('throws on a time or date it cannot read', () => {
    expect(() => planNotifications({ ...all, now: 'now' })).toThrow(RangeError);
    expect(() => planNotifications({ ...all, reminders: { checkIn: { time: '25:00' } } })).toThrow(RangeError);
    expect(() => planNotifications({ ...all, reminders: { measureDay: { nextDate: '2025-02-30', time: '09:00' } } })).toThrow(RangeError);
  });
});
