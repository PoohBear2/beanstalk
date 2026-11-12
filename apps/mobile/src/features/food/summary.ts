import type { FoodLogRow } from '@beanstalk/db';
import { dailyTargets, FOOD_GROUPS, foodGroupProgress, foodGroupTargets, NUTRIENT_KEYS, weeklyAdequacy, WINDOW_DAYS, type AdequacyResult, type FoodGroup, type NutrientKey, type Sex } from '@beanstalk/nutrition';
import { addDays, ageYearsOn } from '@/state/dates';
import { buildDays, toLoggedItem } from './days';
import { ideaFor } from './ideas';

export interface GroupLine { group: FoodGroup; amount: number; target: number | null; fraction: number }
export interface NutrientLine { key: NutrientKey; rating: 'on_track' | 'could_use_more'; idea: string }
export interface WeekSummary {
  daysUsed: number;
  daysNeeded: number;
  /** Empty until enough usable days are logged. */
  lines: NutrientLine[];
}

/** First day of the window the weekly guide reads, for loading the rows. */
export function weekWindowStart(today: string): string {
  return addDays(today, -(WINDOW_DAYS - 1));
}

/** Today's amount in each food group, with the target for the person's age when there is one. Amounts only. */
export function groupLines(todayRows: readonly Pick<FoodLogRow, 'grams' | 'nutrients' | 'groups'>[], person: { sex: Sex; dob: string }, today: string): GroupLine[] {
  const targets = foodGroupTargets(person.sex, ageYearsOn(person.dob, today));
  const items = todayRows.map(toLoggedItem);
  if (targets) {
    const progress = foodGroupProgress(items, targets);
    return FOOD_GROUPS.map((group) => ({ group, amount: progress[group].amount, target: progress[group].target, fraction: progress[group].fraction }));
  }
  // Outside the ages the targets cover: show what was logged, against nothing.
  const sums = foodGroupProgress(items, { fruit: 0, vegetables: 0, grains: 0, protein: 0, dairy: 0 });
  return FOOD_GROUPS.map((group) => ({ group, amount: sums[group].amount, target: null, fraction: 0 }));
}

/** The weekly guide, or null when the person's age has no targets. */
export function weekSummary(
  rows: readonly Pick<FoodLogRow, 'day' | 'grams' | 'nutrients' | 'groups'>[],
  reviews: readonly { day: string; usualDay: boolean }[],
  person: { sex: Sex; dob: string; weightKg?: number | null },
  today: string,
): WeekSummary | null {
  const targets = dailyTargets(person.sex, ageYearsOn(person.dob, today), person.weightKg ?? undefined);
  if (!targets) return null;
  const result: AdequacyResult = weeklyAdequacy(buildDays(rows, reviews), targets, today);
  const turn = Math.floor(Date.parse(`${today}T00:00:00Z`) / (7 * 86_400_000)); // a new idea each week
  const lines: NutrientLine[] = [];
  for (const key of NUTRIENT_KEYS) {
    const rating = result.nutrients[key].rating;
    if (rating !== 'not_enough_data') lines.push({ key, rating, idea: ideaFor(key, turn) });
  }
  return { daysUsed: result.daysUsed, daysNeeded: result.daysNeeded, lines };
}
