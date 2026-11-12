import { ASSUMED } from './assumptions';

/**
 * When to ask the two follow-up questions after a meal is logged, and what the evening review
 * asks about. After the detail and forgotten-food passes of the USDA Automated Multiple-Pass
 * Method (used by ASA24). Returns decisions and keys; the words live in the app.
 */
export type AdditionOption = 'butter' | 'oil' | 'sauce' | 'cheese';
export const ADDITION_OPTIONS: readonly AdditionOption[] = ASSUMED.additionOptions;

export type ForgottenFood = 'snacks' | 'fruit' | 'vegetables' | 'cheese' | 'milk' | 'juice' | 'water' | 'sweets';
export const FORGOTTEN_FOODS: readonly ForgottenFood[] = ASSUMED.forgottenFoods;

export const GAP_MINUTES = ASSUMED.gapMinutes;

/** A logged item, by its WWEIA food category number (the food database's `wweia_code`). */
export interface MealItem {
  wweiaCategory: number | null | undefined;
}

type Ranges = readonly (readonly [number, number])[];
const inRanges = (code: number | null | undefined, ranges: Ranges): boolean =>
  typeof code === 'number' && ranges.some(([lo, hi]) => code >= lo && code <= hi);

export const isDrink = (item: MealItem): boolean => inRanges(item.wweiaCategory, ASSUMED.wweia.drinks);
export const isAddition = (item: MealItem): boolean => inRanges(item.wweiaCategory, ASSUMED.wweia.additions);
export const takesAdditions = (item: MealItem): boolean => inRanges(item.wweiaCategory, ASSUMED.wweia.takesAdditions);

export interface MealPrompts {
  /** Ask "Anything added?" with `additionOptions`. */
  askAdditions: boolean;
  additionOptions: readonly AdditionOption[];
  /** Ask "A drink with it?". */
  askDrink: boolean;
}

/**
 * askAdditions: the meal has a food that often carries a fat, sauce or cheese, and none is logged.
 * askDrink: the meal has a food, and no drink is logged.
 */
export function mealPrompts(items: readonly MealItem[]): MealPrompts {
  const hasFood = items.some((i) => !isDrink(i));
  return {
    askAdditions: items.some(takesAdditions) && !items.some(isAddition),
    additionOptions: ADDITION_OPTIONS,
    askDrink: hasFood && !items.some(isDrink),
  };
}

export interface DayTimes {
  /** Minutes after midnight the person woke. */
  wakeMinute: number;
  /** Minutes after midnight of the review (later than waking; past midnight is 1440+). */
  reviewMinute: number;
  /** Minutes after midnight of each eating occasion logged that day. */
  occasionMinutes: readonly number[];
}

export interface Gap {
  fromMinute: number;
  toMinute: number;
  kind: 'after_waking' | 'between' | 'before_review' | 'nothing_logged';
}

/** Stretches of GAP_MINUTES or more, while awake, with nothing logged. */
export function findGaps({ wakeMinute, reviewMinute, occasionMinutes }: DayTimes): Gap[] {
  if (!(reviewMinute > wakeMinute)) return [];
  const times = [...new Set(occasionMinutes.filter((m) => Number.isFinite(m) && m >= wakeMinute && m <= reviewMinute))].sort((a, b) => a - b);
  const gaps: Gap[] = [];
  const add = (fromMinute: number, toMinute: number, kind: Gap['kind']) => {
    if (toMinute - fromMinute >= GAP_MINUTES) gaps.push({ fromMinute, toMinute, kind });
  };
  const first = times[0];
  const last = times[times.length - 1];
  if (first === undefined || last === undefined) {
    add(wakeMinute, reviewMinute, 'nothing_logged');
    return gaps;
  }
  add(wakeMinute, first, 'after_waking');
  for (let i = 1; i < times.length; i++) add(times[i - 1]!, times[i]!, 'between');
  add(last, reviewMinute, 'before_review');
  return gaps;
}

export interface EveningReview {
  /** Ask "anything between ... and ...?" for each. */
  gaps: Gap[];
  /** Ask about each of these, whatever the gaps: they are the foods people forget. */
  probes: readonly ForgottenFood[];
}

export function eveningReview(times: DayTimes): EveningReview {
  return { gaps: findGaps(times), probes: FORGOTTEN_FOODS };
}
