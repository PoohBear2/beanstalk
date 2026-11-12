import { ASSUMED } from './assumptions';
import { dateFromDayNumber, dayNumber, isoWeekIndex, requireDayNumber } from './dates';
import type { LocalDate, Streak } from './types';

/**
 * A forgiving streak over local dates.
 *
 * A day counts when it is in `completedDays`. Each ISO week (Monday to Sunday) has one freeze: the first
 * missed day of the week, when there is a streak to protect, is covered and the streak carries on. Freezes
 * do not stack: a freeze never covers the day after a frozen day (so two missed days in a row always break
 * the streak, also across a Sunday-Monday boundary), and an unused freeze is not carried into the next week.
 *
 * The result is what a day-by-day run from the first completed day would have shown: today, while not yet
 * done, is pending and neither counts nor breaks anything. Dates after today, duplicates and strings that
 * are not dates are ignored; the order of the input does not matter.
 */
export function computeStreak(completedDays: readonly LocalDate[], today: LocalDate): Streak {
  const todayN = requireDayNumber(today);
  const done = new Set<number>();
  let first = Infinity;
  for (const d of completedDays) {
    const n = dayNumber(d);
    if (n === null || n > todayN) continue;
    done.add(n);
    if (n < first) first = n;
  }

  let current = 0;
  let longest = 0;
  let lastWasFrozen = false;
  const freezesByWeek = new Map<number, number>();
  const frozenDays: LocalDate[] = [];

  for (let n = first; n <= todayN; n++) {
    if (done.has(n)) {
      current += 1;
      if (current > longest) longest = current;
      lastWasFrozen = false;
      continue;
    }
    if (n === todayN) break; // today is still open
    const week = isoWeekIndex(n);
    const used = freezesByWeek.get(week) ?? 0;
    if (current > 0 && !lastWasFrozen && used < ASSUMED.streakFreezesPerWeek) {
      freezesByWeek.set(week, used + 1);
      frozenDays.push(dateFromDayNumber(n));
      lastWasFrozen = true;
    } else {
      current = 0;
      lastWasFrozen = false;
    }
  }

  return {
    current,
    longest,
    freezeUsedThisWeek: (freezesByWeek.get(isoWeekIndex(todayN)) ?? 0) > 0,
    atRisk: current > 0 && !done.has(todayN),
    frozenDays,
  };
}
