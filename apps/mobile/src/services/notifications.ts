import { getSetting, listMeasurements, type Db } from '@beanstalk/db';
import { planNotifications } from '@beanstalk/habits';
import * as Notifications from 'expo-notifications';
import { DEFAULT_MEASURE_TIME, measureEveryOf, nextMeasureDay, parseReminders, upcomingMeasureDays, type ReminderPrefs as SavedPrefs } from '@/features/habits/plan';

/** The saved preferences plus the next measure day (worked out from the last measurement by the caller). */
export type ReminderPrefs = SavedPrefs & { measureDay?: string };

const TEXT: Record<string, { title: string; body: string }> = {
  check_in: { title: 'Daily check-in', body: 'Log sleep and activity for today.' },
  wind_down: { title: 'Wind down', body: 'Bedtime is in 30 minutes.' },
  measure_day: { title: 'Measure day', body: 'Time for this month’s height.' },
  food_review: { title: 'Anything missed?', body: 'Take 30 seconds to check today’s food.' },
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/**
 * No free trial is offered any more, so this notice is never scheduled now. One already pending for someone
 * who started a trial on an older build was promised to them, so it is still left to fire.
 */
const LEGACY_TRIAL_ID = 'trial_ending';

export async function askPermission(): Promise<boolean> {
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Replaces every pending reminder with the plan for these preferences. Safe to call often. */
export async function applyReminders(prefs: ReminderPrefs, nowStamp: string): Promise<number> {
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
    if (n.identifier !== LEGACY_TRIAL_ID) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  const every = measureEveryOf(prefs.measureEvery);
  const measureTime = prefs.measureTime ?? DEFAULT_MEASURE_TIME;
  const plan = planNotifications({
    reminders: {
      checkIn: prefs.checkIn ? { time: prefs.checkIn } : undefined,
      windDown: prefs.bedtime ? { bedtime: prefs.bedtime } : undefined,
      foodReview: prefs.foodReview ? { time: prefs.foodReview } : undefined,
      // The planner repeats monthly; a slower rhythm is dated one-offs, added below.
      measureDay: prefs.measureDay && every === 1 ? { nextDate: prefs.measureDay, time: measureTime } : undefined,
    },
    now: nowStamp.slice(0, 16),
    daysAhead: 60,
  });
  if (prefs.measureDay && every !== 1) {
    for (const date of [prefs.measureDay, ...upcomingMeasureDays(prefs.measureDay, every, 3)]) {
      const fireAt = `${date}T${measureTime}:00`;
      if (fireAt > nowStamp) plan.push({ id: `measure_day:once:${date}T${measureTime}`, fireAt, kind: 'measure_day' });
    }
  }
  for (const n of plan) {
    const [date, time] = n.fireAt.split('T') as [string, string];
    const [hour, minute] = time.split(':').map(Number) as [number, number];
    const [, , day] = date.split('-').map(Number) as [number, number, number];
    const trigger: Notifications.NotificationTriggerInput =
      n.repeats === 'daily' ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute }
      : n.repeats === 'monthly' ? { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day, hour, minute }
      : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(`${date}T${time}:00`) };
    await Notifications.scheduleNotificationAsync({ identifier: n.id, content: TEXT[n.kind] ?? { title: 'Beanstalk', body: '' }, trigger });
  }
  return plan.length;
}

/**
 * Brings the pending reminders in line with what is saved, without ever prompting. Reminders belong to
 * the app proper: with no entitlement (not subscribed yet, or lapsed) every one of them is cancelled, so
 * nobody is nudged towards a paywall. A trial-ending notice from an older build is the only one left alone.
 */
export async function syncReminders(db: Db, profileId: number | null, entitled: boolean, nowStamp: string): Promise<void> {
  if (!entitled) {
    for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
      if (n.identifier !== LEGACY_TRIAL_ID) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
    return;
  }
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  const prefs = parseReminders(await getSetting(db, 'reminders'));
  let measureDay: string | undefined;
  if (prefs.measure && profileId !== null) {
    const rows = await listMeasurements(db, profileId);
    const last = rows[rows.length - 1]?.takenAt.slice(0, 10);
    measureDay = last ? nextMeasureDay(last, measureEveryOf(prefs.measureEvery)) : undefined;
  }
  await applyReminders({ ...prefs, measureDay }, nowStamp);
}
