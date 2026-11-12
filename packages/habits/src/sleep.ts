import { ASSUMED } from './assumptions';
import { dayNumber, requireClockMinutes, requireDayNumber } from './dates';
import { habitTargets } from './targets';
import type { ClockTime, LocalDate, SleepClass, SleepEntry, SleepRange, WeeklySleep } from './types';

const MINUTES_PER_DAY = 24 * 60;

/** Minutes from bedtime to wake time; a wake time earlier on the clock is the next morning. Equal times are 0. */
export function sleepDurationMinutes(bedtime: ClockTime, wake: ClockTime): number {
  const bed = requireClockMinutes(bedtime);
  const up = requireClockMinutes(wake);
  return up >= bed ? up - bed : up + MINUTES_PER_DAY - bed;
}

/** Where a duration sits against a target range; both ends of the range are in range. */
export function classifySleep(hours: number, range: SleepRange): SleepClass {
  if (hours < range.minHours) return 'short';
  if (range.maxHours !== null && hours > range.maxHours) return 'long';
  return 'in_range';
}

/**
 * Average sleep over the seven days ending today, against the target for the age.
 * A date logged twice counts once (the later entry in the list wins); future dates are left out.
 */
export function weeklySleep(entries: readonly SleepEntry[], today: LocalDate, ageYears: number): WeeklySleep {
  const end = requireDayNumber(today);
  const start = end - (ASSUMED.sleepAverageDays - 1);
  const byDay = new Map<number, number>();
  for (const e of entries) {
    const n = dayNumber(e.date);
    if (n === null || n < start || n > end) continue;
    byDay.set(n, sleepDurationMinutes(e.bedtime, e.wake));
  }
  if (byDay.size === 0) return { nights: 0, averageHours: null, classification: null };
  let total = 0;
  for (const minutes of byDay.values()) total += minutes;
  const averageHours = total / byDay.size / 60;
  const target = habitTargets(ageYears).sleep;
  return { nights: byDay.size, averageHours, classification: target ? classifySleep(averageHours, target) : null };
}
