import { ASSUMED } from './assumptions';
import { addMonthsClamped, dayNumber, requireClockMinutes, requireDayNumber } from './dates';
import type { ClockTime, DayHeight, HeightEntry, LocalDate, TimeOfDay, TimeOfDayNote } from './types';

/** The measure day after a measurement: the same day one calendar month later, or that month's last day. */
export function nextMeasureDate(lastMeasurement: LocalDate): LocalDate {
  return addMonthsClamped(lastMeasurement, ASSUMED.measureIntervalMonths);
}

/** True when nothing was measured yet, or today is on or after the next measure day. */
export function isDue(lastMeasurement: LocalDate | null, today: LocalDate): boolean {
  const todayN = requireDayNumber(today);
  if (lastMeasurement === null) return true;
  return todayN >= requireDayNumber(nextMeasureDate(lastMeasurement));
}

/**
 * One height per day: the mean of that day's entries, days in date order. A day whose entries are more than
 * the tolerance apart is flagged so the app can ask for another reading. Entries without a real date or a
 * positive height are left out.
 */
export function averageSameDay(entries: readonly HeightEntry[], toleranceCm: number = ASSUMED.sameDayToleranceCm): DayHeight[] {
  const byDay = new Map<number, { date: LocalDate; heights: number[] }>();
  for (const e of entries) {
    const n = dayNumber(e.date);
    if (n === null || !Number.isFinite(e.heightCm) || e.heightCm <= 0) continue;
    const day = byDay.get(n);
    if (day) day.heights.push(e.heightCm);
    else byDay.set(n, { date: e.date, heights: [e.heightCm] });
  }
  return [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, { date, heights }]) => {
      const spreadCm = Math.max(...heights) - Math.min(...heights);
      const heightCm = heights.reduce((s, h) => s + h, 0) / heights.length;
      // A hair of float noise must not flag two entries exactly the tolerance apart.
      return { date, heightCm, count: heights.length, spreadCm, inconsistent: spreadCm > toleranceCm + 1e-9 };
    });
}

export function timeOfDayBucket(time: ClockTime): TimeOfDay {
  return requireClockMinutes(time) < ASSUMED.morningEndsHour * 60 ? 'morning' : 'evening';
}

/**
 * People are tallest on getting up and lose about 1.5 cm by evening (PUBLISHED.diurnalLossMm), so a morning
 * reading after an evening one overstates growth and the reverse hides it. Returns the note to show when
 * the part of the day changed, null when it did not or there is no previous measurement.
 */
export function timeOfDayNote(previousTime: ClockTime | null, newTime: ClockTime): TimeOfDayNote | null {
  const now = timeOfDayBucket(newTime);
  if (previousTime === null) return null;
  const before = timeOfDayBucket(previousTime);
  if (before === now) return null;
  return now === 'morning' ? 'morning_after_evening' : 'evening_after_morning';
}
