import { planNotifications } from '@beanstalk/habits';
import * as Notifications from 'expo-notifications';

export interface ReminderPrefs { checkIn?: string; bedtime?: string; foodReview?: string; measureDay?: string }

const TEXT: Record<string, { title: string; body: string }> = {
  check_in: { title: 'Daily check-in', body: 'Log sleep and activity for today.' },
  wind_down: { title: 'Wind down', body: 'Bedtime is in 30 minutes.' },
  measure_day: { title: 'Measure day', body: 'Time for this month’s height.' },
  food_review: { title: 'Anything missed?', body: 'Take 30 seconds to check today’s food.' },
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function askPermission(): Promise<boolean> {
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Replaces every pending reminder with the plan for these preferences. Safe to call often. */
export async function applyReminders(prefs: ReminderPrefs, nowStamp: string): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const plan = planNotifications({
    reminders: {
      checkIn: prefs.checkIn ? { time: prefs.checkIn } : undefined,
      windDown: prefs.bedtime ? { bedtime: prefs.bedtime } : undefined,
      foodReview: prefs.foodReview ? { time: prefs.foodReview } : undefined,
      measureDay: prefs.measureDay ? { nextDate: prefs.measureDay, time: '09:00' } : undefined,
    },
    now: nowStamp.slice(0, 16),
    daysAhead: 60,
  });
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
