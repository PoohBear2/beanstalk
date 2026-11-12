import type { Meal } from '@beanstalk/db';
import { localDay, localStamp } from '@/state/dates';

export const MEALS: readonly Meal[] = ['breakfast', 'lunch', 'dinner', 'snack'];

/** Start of each slot in minutes after midnight. Before the first and between meals it is a snack. */
const SLOTS: readonly { from: number; to: number; meal: Meal }[] = [
  { from: 4 * 60, to: 10 * 60 + 30, meal: 'breakfast' },
  { from: 11 * 60, to: 14 * 60 + 30, meal: 'lunch' },
  { from: 17 * 60, to: 21 * 60, meal: 'dinner' },
];
/** The time a meal is filed under when it is logged at another time of day. */
const USUAL_MINUTE: Record<Exclude<Meal, 'snack'>, number> = { breakfast: 8 * 60, lunch: 12 * 60 + 30, dinner: 18 * 60 + 30 };

/** The meal a person is most likely logging at this time of day. */
export function mealSlotAt(hour: number, minute = 0): Meal {
  const m = hour * 60 + minute;
  return SLOTS.find((s) => m >= s.from && m < s.to)?.meal ?? 'snack';
}

export function isMeal(v: unknown): v is Meal {
  return typeof v === 'string' && (MEALS as readonly string[]).includes(v);
}

/** The meal to pre-pick: the one asked for in the route, else by the clock. */
export function pickMeal(param: unknown, now: Date): Meal {
  return isMeal(param) ? param : mealSlotAt(now.getHours(), now.getMinutes());
}

/**
 * When the food was eaten. Logged in its own slot (or as a snack): now. Logged later, such as
 * breakfast entered in the evening: the meal's usual time that day, so the evening check does not
 * see a gap where there was a meal. Never later than now.
 */
export function eatenAtFor(meal: Meal, now: Date): string {
  if (meal === 'snack' || mealSlotAt(now.getHours(), now.getMinutes()) === meal) return localStamp(now);
  const usual = USUAL_MINUTE[meal];
  const nowMinute = now.getHours() * 60 + now.getMinutes();
  if (usual >= nowMinute) return localStamp(now);
  return `${localDay(now)}T${String(Math.floor(usual / 60)).padStart(2, '0')}:${String(usual % 60).padStart(2, '0')}:00`;
}
