import { checkInDays, getSetting, listActivity, listFoodBetween, listMeasurements, listRoutineCompletions, listSleep, type Db, type Profile } from '@beanstalk/db';
import { classifySleep, computeStreak, habitTargets } from '@beanstalk/habits';
import { ageYearsOn, localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';
import { EMPTY_STATS, type Stats } from './achievements';
import { goalKey, parseGoal } from './insights';

const FIRST = '0000-01-01';
const LAST = '9999-12-31';

export interface Logs { sleep: { day: string; hours: number }[]; activeDays: string[]; routines: { day: string; routineId: string }[]; goalCm: number | null; stats: Stats }

export async function readLogs(db: Db, p: Profile, today: string): Promise<Logs> {
  const [days, sleep, activity, routines, food, measurements, goalRaw] = await Promise.all([
    checkInDays(db, p.id), listSleep(db, p.id, FIRST, LAST), listActivity(db, p.id, FIRST, LAST), listRoutineCompletions(db, p.id, FIRST, LAST),
    listFoodBetween(db, p.id, FIRST, LAST), listMeasurements(db, p.id), getSetting(db, goalKey(p.id)),
  ]);
  const targets = habitTargets(ageYearsOn(p.dob, today));
  const goalMinutes = targets.activity?.kind === 'daily_average' ? targets.activity.mvpaMinutesPerDay : 30;
  const perDay = new Map<string, Set<string>>();
  for (const r of routines) perDay.set(r.day, (perDay.get(r.day) ?? new Set()).add(r.routineId));
  const count = (id: string) => routines.filter((r) => r.routineId === id).length;
  const goalCm = parseGoal(goalRaw);
  const stats: Stats = {
    checkInDays: new Set(days).size,
    longestStreak: computeStreak(days, today).longest,
    sleepNights: sleep.length,
    sleepInRange: targets.sleep ? sleep.filter((s) => classifySleep(s.hours, targets.sleep!) === 'in_range').length : 0,
    routinesDone: routines.length,
    posture: count('posture'), jumps: count('jumps'), strength: count('strength'),
    fullDays: [...perDay.values()].filter((s) => s.size >= 3).length,
    foodDays: new Set(food.map((f) => f.day)).size,
    measurements: measurements.length,
    activeGoalDays: activity.filter((a) => a.minutes >= goalMinutes).length,
    goalSet: goalCm !== null,
  };
  return { sleep, activeDays: activity.filter((a) => a.minutes > 0).map((a) => a.day), routines, goalCm, stats };
}

const NONE: Logs = { sleep: [], activeDays: [], routines: [], goalCm: null, stats: EMPTY_STATS };
/** Logs and badge counts of the active profile, re-read after every write. */
export function useLogs(): Logs | undefined {
  const { active } = useApp();
  const today = localDay();
  return useLive(async (db) => (active ? readLogs(db, active, today) : NONE), [active?.id, today]);
}
