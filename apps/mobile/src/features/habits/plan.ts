import { ROUTINES, addMonthsClamped, clockMinutes, dayNumber, habitTargets, sleepDurationMinutes, type RoutineId } from '@beanstalk/habits';

/**
 * The daily plan a person sets up in the quiz and lives with on the Today tab: which habits they want,
 * their usual bedtime and wake time, and how often their measure day comes round. One record per
 * profile; the Today tab, the Food tab's pause switch and the reminders all read from what is saved here.
 */
export type HabitId = 'sleep' | 'activity' | RoutineId | 'food';
export const HABITS: readonly HabitId[] = ['sleep', 'activity', ...ROUTINES.map((r) => r.id), 'food'];

export interface DailyPlan { habits: HabitId[]; bedtime: string; wake: string }
export const planKey = (profileId: number): string => `daily_plan_${profileId}`;

const clock = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** A clock time moved by half-hour steps, wrapping past midnight. */
export function shiftClock(time: string, steps: number): string {
  return clock((clockMinutes(time) ?? 0) + steps * 30);
}

/** Every habit on, a 07:00 wake-up, and a bedtime that lands inside the sleep range for the age. */
export function defaultPlan(ageYears: number): DailyPlan {
  const range = habitTargets(Math.max(0, ageYears)).sleep;
  const hours = range ? range.minHours + (range.maxHours !== null ? Math.round(range.maxHours - range.minHours) / 2 : 1) : 9;
  return { habits: [...HABITS], bedtime: clock(7 * 60 - Math.round(hours * 2) * 30), wake: '07:00' };
}

/** Reads a saved plan; anything missing or not understood falls back to the default for the age. */
export function parsePlan(raw: string | null | undefined, ageYears: number): DailyPlan {
  const base = defaultPlan(ageYears);
  let v: Record<string, unknown> = {};
  try { const j: unknown = raw ? JSON.parse(raw) : null; if (j && typeof j === 'object' && !Array.isArray(j)) v = j as Record<string, unknown>; } catch { /* default */ }
  const habits = Array.isArray(v.habits) ? HABITS.filter((h) => (v.habits as unknown[]).includes(h)) : base.habits;
  const time = (t: unknown, fallback: string) => (typeof t === 'string' && clockMinutes(t) !== null ? t : fallback);
  return { habits, bedtime: time(v.bedtime, base.bedtime), wake: time(v.wake, base.wake) };
}

export function planHours(plan: Pick<DailyPlan, 'bedtime' | 'wake'>): number {
  return sleepDurationMinutes(plan.bedtime, plan.wake) / 60;
}

/** The active-minutes goal the Today tab uses for an age. */
export function activeGoalMinutes(ageYears: number): number {
  const t = habitTargets(Math.max(0, ageYears)).activity;
  return t?.kind === 'daily_average' ? t.mvpaMinutesPerDay : 30;
}

export function habitLabel(id: HabitId): string {
  if (id === 'sleep') return 'Sleep';
  if (id === 'activity') return 'Active minutes';
  if (id === 'food') return 'Food log';
  return ROUTINES.find((r) => r.id === id)?.title ?? id;
}

/** What the week view counts: only the habits in the plan. */
export function planTasks(plan: Pick<DailyPlan, 'habits'>): { sleep: boolean; active: boolean; routines: string[] } {
  return { sleep: plan.habits.includes('sleep'), active: plan.habits.includes('activity'), routines: ROUTINES.filter((r) => plan.habits.includes(r.id)).map((r) => r.id) };
}

/** The plan in a few words each, for the preview and the paywall: "Sleep 22:00–07:00 · 9 h". */
export function planLines(plan: DailyPlan, ageYears: number): string[] {
  const h = planHours(plan);
  const out: string[] = [];
  for (const id of plan.habits) {
    if (id === 'sleep') out.push(`Sleep ${plan.bedtime}–${plan.wake} · ${Number.isInteger(h) ? h : h.toFixed(1)} h`);
    else if (id === 'activity') out.push(`${activeGoalMinutes(ageYears)} active minutes`);
    else if (id === 'food') out.push('Food log, no calories');
    else { const r = ROUTINES.find((x) => x.id === id); if (r) out.push(`${r.title} · ${r.totalMinutes} min`); }
  }
  return out;
}

/** The sleep range for an age in words: "8–10 hours", "7+ hours". Null where no range is published. */
export function sleepRangeWords(ageYears: number): string | null {
  const r = habitTargets(Math.max(0, ageYears)).sleep;
  return r ? (r.maxHours !== null ? `${r.minHours}–${r.maxHours} hours` : `${r.minHours}+ hours`) : null;
}

/** Months between measure days. Monthly is the app's own rhythm; every three months is the lighter option. */
export type MeasureEvery = 1 | 3;
export const measureEveryOf = (v: unknown): MeasureEvery => (v === 3 ? 3 : 1);
export const MEASURE_TIMES = ['08:00', '19:00'] as const;
export const DEFAULT_MEASURE_TIME = '09:00';

export function nextMeasureDay(last: string, every: MeasureEvery): string { return addMonthsClamped(last, every); }
/** True when nothing was measured yet, or today is on or after the next measure day. */
export function measureDue(last: string | null, today: string, every: MeasureEvery): boolean {
  return last === null || (dayNumber(today) ?? 0) >= (dayNumber(nextMeasureDay(last, every)) ?? 0);
}
/** The next `count` measure days after a measurement, each stepped from that first date. */
export function upcomingMeasureDays(last: string, every: MeasureEvery, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addMonthsClamped(last, every * (i + 1)));
}
/** Measure days that fall within `months` of the last measurement. */
export function measureDaysWithin(last: string, every: MeasureEvery, months: number): string[] {
  return upcomingMeasureDays(last, every, Math.floor(months / every));
}

/** What is kept under the `reminders` setting. Times are 'HH:MM'; a missing one is off. */
export interface ReminderPrefs {
  checkIn?: string; bedtime?: string; foodReview?: string;
  measure?: boolean; measureEvery?: MeasureEvery; measureTime?: string;
}
export function parseReminders(raw: string | null | undefined): ReminderPrefs {
  try { const j: unknown = raw ? JSON.parse(raw) : null; return j && typeof j === 'object' && !Array.isArray(j) ? (j as ReminderPrefs) : {}; } catch { return {}; }
}
