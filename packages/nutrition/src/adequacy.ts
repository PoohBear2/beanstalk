import { ASSUMED } from './assumptions';
import type { DailyTargets } from './dri';
import { scaleNutrients, sumNutrients } from './portions';
import { NUTRIENT_KEYS, type LoggedDay, type NutrientAmounts, type NutrientKey, type Rating } from './types';

export const MIN_LOGGED_DAYS = ASSUMED.minLoggedDays;
export const WINDOW_DAYS = ASSUMED.windowDays;

/**
 * Key for the plain-language note the app must show beside any rating: this is a weekly guide
 * from what was logged, not a measurement of the body. The words live in the app.
 */
export const ADEQUACY_DISCLAIMER_KEY = 'nutrition.weekly_guide_not_measurement';

export type AdequacyNote = 'vitamin_d_also_from_sun';

export interface NutrientAdequacy {
  /** Mean daily intake over the days used, in the nutrient's unit. Null until there are enough days. */
  meanIntake: number | null;
  target: number;
  /** meanIntake / target. Null until there are enough days. */
  shareOfTarget: number | null;
  rating: Rating;
}

export interface AdequacyResult {
  /** Usable logged days found in the window, at most MIN_LOGGED_DAYS. */
  daysUsed: number;
  daysNeeded: number;
  windowStart: string;
  windowEnd: string;
  nutrients: Record<NutrientKey, NutrientAdequacy>;
  notes: AdequacyNote[];
  disclaimerKey: typeof ADEQUACY_DISCLAIMER_KEY;
}

const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Day number of a 'YYYY-MM-DD' date, or null when it is not a real date. */
function dayNumber(date: string): number | null {
  const m = ISO_DATE.exec(date);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return t / DAY_MS;
}
const isoDate = (dayNo: number): string => new Date(dayNo * DAY_MS).toISOString().slice(0, 10);

function dayIntake(day: LoggedDay): NutrientAmounts {
  return sumNutrients(day.items.map((i) => scaleNutrients(i.per100g, i.grams)));
}

/**
 * Mean intake of each nutrient over the 7 most recent usable logged days within the 14 days
 * ending on `asOfDate`, and a rating against the daily targets.
 *
 * A usable day has at least one item and is marked usual. With fewer than 7, nothing is rated.
 * The rating is 'on_track' when the mean is at least ASSUMED.onTrackShareOfTarget of the target.
 * There is no per-day result, by design: one day says little about usual intake.
 */
export function weeklyAdequacy(days: readonly LoggedDay[], targets: DailyTargets, asOfDate: string): AdequacyResult {
  const end = dayNumber(asOfDate);
  if (end === null) throw new RangeError(`asOfDate must be YYYY-MM-DD, got "${asOfDate}"`);
  const start = end - WINDOW_DAYS + 1;

  const byDay = new Map<number, NutrientAmounts>();
  for (const day of days) {
    const n = dayNumber(day.date);
    if (n === null || n < start || n > end) continue;
    if (day.items.length === 0) continue;
    if (!day.usualDay && !ASSUMED.unusualDaysCount) continue;
    const intake = dayIntake(day);
    const seen = byDay.get(n);
    byDay.set(n, seen ? sumNutrients([seen, intake]) : intake);
  }
  const used = [...byDay.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, MIN_LOGGED_DAYS)
    .map(([, intake]) => intake);
  const enough = used.length >= MIN_LOGGED_DAYS;
  const total = sumNutrients(used);

  const nutrients = {} as Record<NutrientKey, NutrientAdequacy>;
  for (const k of NUTRIENT_KEYS) {
    const target = targets[k];
    if (!enough) {
      nutrients[k] = { meanIntake: null, target, shareOfTarget: null, rating: 'not_enough_data' };
      continue;
    }
    const meanIntake = total[k] / used.length;
    const shareOfTarget = meanIntake / target;
    nutrients[k] = {
      meanIntake,
      target,
      shareOfTarget,
      rating: shareOfTarget >= ASSUMED.onTrackShareOfTarget ? 'on_track' : 'could_use_more',
    };
  }
  return {
    daysUsed: used.length,
    daysNeeded: MIN_LOGGED_DAYS,
    windowStart: isoDate(start),
    windowEnd: isoDate(end),
    nutrients,
    notes: ['vitamin_d_also_from_sun'],
    disclaimerKey: ADEQUACY_DISCLAIMER_KEY,
  };
}
