import { ASSUMED, PUBLISHED } from './assumptions';
import { addMonthsClamped, clockFromMinutes, dateFromDayNumber, pad, requireClockMinutes, requireDayNumber } from './dates';
import type { NotificationKind, PlanInput, PlannedNotification } from './types';

export type { PlanInput, PlannedNotification, ReminderSettings, NotificationKind } from './types';

const NOW_RE = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/;
const MINUTES_PER_DAY = 24 * 60;

/**
 * The local notifications that should be pending, for the app to diff against what is scheduled.
 *
 * - Daily reminders are one repeating notification each; the measure day is one monthly repeating
 *   notification when its day exists in every month (1st-28th), otherwise dated one-offs clamped to each
 *   month's length, as far as `daysAhead` (and always at least the next one).
 * - Ids are a function of what the reminder is (kind, repeat, time, date), never of `now`: the same
 *   settings give the same ids on any day, and a changed time gives a new id.
 * - Nothing fires at or before `now`. A repeating notification's `fireAt` is its next firing.
 * - Never more than 64 (iOS keeps only the soonest 64 pending; a repeating one counts once). When over,
 *   repeating notifications are kept first, then the soonest one-offs.
 * - No copy: the app writes the text for each kind.
 */
export function planNotifications(input: PlanInput): PlannedNotification[] {
  const now = parseNow(input.now);
  const { checkIn, windDown, measureDay, foodReview } = input.reminders;
  const repeating: PlannedNotification[] = [];
  const oneOffs: PlannedNotification[] = [];

  const daily = (kind: NotificationKind, minutes: number): void => {
    const day = minutes > now.minutes ? now.day : now.day + 1;
    const time = clockFromMinutes(minutes);
    repeating.push({ id: `${kind}:daily:${time}`, fireAt: stamp(dateFromDayNumber(day), time), kind, repeats: 'daily' });
  };

  if (checkIn) daily('check_in', requireClockMinutes(checkIn.time));
  if (windDown) {
    const lead = windDown.leadMinutes ?? ASSUMED.windDownLeadMinutes;
    if (!Number.isInteger(lead) || lead < 0 || lead >= MINUTES_PER_DAY) throw new RangeError(`Not a lead in minutes: ${lead}`);
    daily('wind_down', (requireClockMinutes(windDown.bedtime) - lead + MINUTES_PER_DAY) % MINUTES_PER_DAY);
  }
  if (foodReview) daily('food_review', requireClockMinutes(foodReview.time));

  if (measureDay) {
    const minutes = requireClockMinutes(measureDay.time);
    const time = clockFromMinutes(minutes);
    requireDayNumber(measureDay.nextDate);
    const dayOfMonth = Number(measureDay.nextDate.slice(8, 10));
    const isAfterNow = (date: string): boolean => {
      const day = requireDayNumber(date);
      return day > now.day || (day === now.day && minutes > now.minutes);
    };
    // Always stepped from the anchor date, so a clamped month (Feb 28) does not pull later months back.
    let step = 0;
    while (!isAfterNow(addMonthsClamped(measureDay.nextDate, step))) step += 1;
    const next = addMonthsClamped(measureDay.nextDate, step);

    if (dayOfMonth <= ASSUMED.lastDayInEveryMonth) {
      repeating.push({ id: `measure_day:monthly:${pad(dayOfMonth)}:${time}`, fireAt: stamp(next, time), kind: 'measure_day', repeats: 'monthly' });
    } else {
      const horizon = now.day + Math.max(0, Math.floor(input.daysAhead));
      const cap = PUBLISHED.iosPendingNotificationLimit;
      for (let date = next; oneOffs.length < cap; date = addMonthsClamped(measureDay.nextDate, (step += 1))) {
        if (oneOffs.length > 0 && requireDayNumber(date) > horizon) break;
        oneOffs.push({ id: `measure_day:once:${date}T${time}`, fireAt: stamp(date, time), kind: 'measure_day' });
      }
    }
  }

  const limit = Math.min(PUBLISHED.iosPendingNotificationLimit, Math.max(0, Math.floor(input.limit ?? PUBLISHED.iosPendingNotificationLimit)));
  return [...repeating, ...oneOffs]
    .slice(0, limit)
    .sort((a, b) => (a.fireAt < b.fireAt ? -1 : a.fireAt > b.fireAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function parseNow(now: string): { day: number; minutes: number } {
  const m = NOW_RE.exec(now);
  if (!m) throw new RangeError(`Not a local date or date-time: ${now}`);
  const day = requireDayNumber(m[1] as string);
  if (m[2] === undefined) return { day, minutes: -1 }; // start of the day: 00:00 itself is still ahead
  return { day, minutes: requireClockMinutes(`${m[2]}:${m[3]}`) };
}

function stamp(date: string, time: string): string {
  return `${date}T${time}:00`;
}
