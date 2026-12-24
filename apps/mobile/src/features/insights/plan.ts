import { ROUTINES, classifySleep, type SleepRange } from '@beanstalk/habits';
import { addDays } from '@/state/dates';

/** Things that can be ticked on one day: sleep, active minutes, and each routine. */
export const TASKS_PER_DAY = 2 + ROUTINES.length;

export interface DayPlan { day: string; done: number; total: number; sleep: boolean; active: boolean; routines: string[] }
export interface WeekPlan { days: DayPlan[]; done: number; total: number; fraction: number }

/** The seven days ending today, each with what was ticked, counting only the habits in the person's plan. */
const ALL_TASKS = { sleep: true, active: true, routines: ROUTINES.map((r) => r.id as string) };

export function weekPlan(today: string, logs: { sleepDays: readonly string[]; activeDays: readonly string[]; routines: readonly { day: string; routineId: string }[] }, tasks: { sleep: boolean; active: boolean; routines: readonly string[] } = ALL_TASKS): WeekPlan {
  const perDay = (tasks.sleep ? 1 : 0) + (tasks.active ? 1 : 0) + tasks.routines.length;
  const days: DayPlan[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = addDays(today, -i);
    const routines = [...new Set(logs.routines.filter((r) => r.day === day && tasks.routines.includes(r.routineId)).map((r) => r.routineId))];
    const sleep = tasks.sleep && logs.sleepDays.includes(day);
    const active = tasks.active && logs.activeDays.includes(day);
    days.push({ day, sleep, active, routines, done: (sleep ? 1 : 0) + (active ? 1 : 0) + routines.length, total: perDay });
  }
  const done = days.reduce((s, d) => s + d.done, 0);
  const total = days.length * perDay;
  return { days, done, total, fraction: total > 0 ? done / total : 0 };
}

/** Routines finished per level. */
export const LEVEL_SIZE = 10;
/** Level from all-time finished routines. It only ever goes up. */
export function level(routinesDone: number): { level: number; into: number; size: number } {
  const n = Math.max(0, Math.floor(routinesDone));
  return { level: 1 + Math.floor(n / LEVEL_SIZE), into: n % LEVEL_SIZE, size: LEVEL_SIZE };
}

export interface SleepNight { day: string; hours: number | null; cls: 'in_range' | 'short' | 'long' | null }
export interface SleepWeek { nights: SleepNight[]; logged: number; totalHours: number; goalHours: number | null; inRange: number; average: number | null; streak: number }

/** The seven nights ending today against the age's sleep range, and the run of logged nights. */
export function sleepWeek(today: string, rows: readonly { day: string; hours: number }[], range: SleepRange | null): SleepWeek {
  const byDay = new Map(rows.map((r) => [r.day, r.hours]));
  const nights: SleepNight[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = addDays(today, -i);
    const hours = byDay.get(day) ?? null;
    nights.push({ day, hours, cls: hours !== null && range ? classifySleep(hours, range) : null });
  }
  const logged = nights.filter((n) => n.hours !== null);
  const totalHours = logged.reduce((s, n) => s + (n.hours ?? 0), 0);
  // Today not logged yet does not break the run.
  let streak = 0;
  for (let d = byDay.has(today) ? today : addDays(today, -1); byDay.has(d); d = addDays(d, -1)) streak++;
  return { nights, logged: logged.length, totalHours, goalHours: range ? range.minHours * 7 : null, inRange: nights.filter((n) => n.cls === 'in_range').length, average: logged.length ? totalHours / logged.length : null, streak };
}

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const weekdayLetter = (day: string): string => WEEKDAY[new Date(`${day}T12:00:00`).getDay()] as string;
