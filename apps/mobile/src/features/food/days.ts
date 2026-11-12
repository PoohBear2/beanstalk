import type { FoodLogRow, Meal } from '@beanstalk/db';
import { FOOD_GROUPS, NUTRIENT_KEYS, type FoodGroup, type LoggedDay, type LoggedItem, type Per100g } from '@beanstalk/nutrition';
import { MEALS } from './mealSlot';

/** A saved row as the nutrition package reads it: grams, per-100 g values and its food-group share. */
export function toLoggedItem(row: Pick<FoodLogRow, 'grams' | 'nutrients' | 'groups'>): LoggedItem {
  const grams = Number.isFinite(row.grams) && row.grams > 0 ? row.grams : 0;
  const per100g: Per100g = {};
  if (grams > 0) {
    for (const k of NUTRIENT_KEYS) {
      const v = row.nutrients[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) per100g[k] = (v * 100) / grams;
    }
  }
  const group = FOOD_GROUPS.find((g) => typeof row.groups[g] === 'number' && (row.groups[g] as number) > 0) as FoodGroup | undefined;
  return { grams, per100g, foodGroup: group && grams > 0 ? { group, eqPer100g: ((row.groups[group] as number) * 100) / grams } : null };
}

/**
 * The days for the weekly guide: one per calendar day with a log. A day is usual unless its
 * evening check said it was not; a day with no check counts as usual.
 */
export function buildDays(rows: readonly Pick<FoodLogRow, 'day' | 'grams' | 'nutrients' | 'groups'>[], reviews: readonly { day: string; usualDay: boolean }[]): LoggedDay[] {
  const usual = new Map(reviews.map((r) => [r.day, r.usualDay]));
  const byDay = new Map<string, LoggedItem[]>();
  for (const row of rows) {
    const list = byDay.get(row.day) ?? [];
    list.push(toLoggedItem(row));
    byDay.set(row.day, list);
  }
  return [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, items]) => ({ date, items, usualDay: usual.get(date) ?? true }));
}

export function groupByMeal<T extends { meal: Meal }>(rows: readonly T[]): Record<Meal, T[]> {
  const out: Record<Meal, T[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
  for (const r of rows) (out[r.meal] ?? out.snack).push(r);
  return out;
}
export { MEALS };

/** Minutes after midnight from 'YYYY-MM-DDTHH:MM:SS' or 'HH:MM'. Null when there is no time. */
export function minuteOf(stamp: string): number | null {
  const m = /(?:T|^)(\d{2}):(\d{2})/.exec(stamp);
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  return v >= 0 && v < 1440 ? v : null;
}

/** Eating occasions of a day, in minutes after midnight, for the evening check. */
export function occasionMinutes(rows: readonly Pick<FoodLogRow, 'eatenAt'>[]): number[] {
  return [...new Set(rows.flatMap((r) => minuteOf(r.eatenAt) ?? []))].sort((a, b) => a - b);
}

export const DEFAULT_WAKE_MINUTE = 7 * 60;

/** Times for the evening check: waking (from the sleep log when there is one), now, and what was logged. */
export function reviewTimes(rows: readonly Pick<FoodLogRow, 'eatenAt'>[], wake: string | null | undefined, now: Date): { wakeMinute: number; reviewMinute: number; occasionMinutes: number[] } {
  const reviewMinute = now.getHours() * 60 + now.getMinutes();
  const logged = wake ? minuteOf(wake) : null;
  const wakeMinute = logged !== null && logged < reviewMinute ? logged : Math.min(DEFAULT_WAKE_MINUTE, Math.max(0, reviewMinute - 1));
  return { wakeMinute, reviewMinute, occasionMinutes: occasionMinutes(rows) };
}

/** 870 -> "2:30 pm". */
export function clockLabel(minute: number): string {
  const m = ((Math.round(minute) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
