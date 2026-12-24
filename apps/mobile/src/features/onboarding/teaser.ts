import type { Profile } from '@beanstalk/db';
import { heightPercentile, type Method, type PredictInput, type Sex } from '@beanstalk/engine';
import { STAGES } from '@/features/buddy/buddy';
import { METHOD_NAME } from '@/features/growth/copy';
import { activeGoalMinutes, measureDaysWithin, planHours, sleepRangeWords, type DailyPlan, type MeasureEvery } from '@/features/habits/plan';
import type { GrowthView } from '@/features/growth/profileInput';
import type { Period } from '@/services/purchases';
import { niceDay } from '@/state/dates';
import { formatHeight, formatPercentile } from '@/state/units';

/**
 * What the quiz answers turn into between the last question and the app: the building steps, the
 * "estimate is ready" teaser and the paywall's words. Everything here is read off what was entered.
 * It states today's height and percentile, which the person gave us, and never the adult-height
 * estimate or anything derived from it: that is what the subscription shows.
 */
export interface Subject { child: boolean; name: string }

/** Who the words are about: a parent's child by first name, otherwise "you". */
export function subjectOf(p: Pick<Profile, 'role' | 'name'> | null): Subject {
  return p && p.role === 'child' ? { child: true, name: p.name } : { child: false, name: '' };
}
const whose = (s: Subject) => (s.child ? `${s.name}'s` : 'your');

/** The steps the estimate really takes for these answers, in order. */
export function buildingSteps(s: Subject, sex: Sex | undefined, input: PredictInput | null, method: Method | undefined): string[] {
  const chart = sex ? `the CDC chart for ${sex === 'female' ? 'girls' : 'boys'}` : 'the CDC chart';
  const second =
    method === 'khamis-roche' ? "Applying Khamis-Roche with both parents' heights"
    : method === 'mid-parental' ? "Reading the parents' heights"
    : input && (input.mother || input.father) ? `Following ${whose(s)} growth curve and a parent's height`
    : `Following ${whose(s)} growth curve`;
  return [`Placing ${s.child ? s.name : 'you'} on ${chart}`, second, 'Working out the range'];
}

function ageWords(years: number): string {
  return years >= 2 ? `age ${Math.floor(years)}` : `${Math.max(0, Math.round(years * 12))} months old`;
}

/** The inputs the estimate rests on, as a short list: "age 14, height, weight and both parents' heights". */
export function basisWords(input: PredictInput): string {
  const parts = [ageWords(input.ageYears), 'height'];
  if (input.weightKg !== undefined) parts.push('weight');
  if (input.mother && input.father) parts.push("both parents' heights");
  else if (input.mother) parts.push("mother's height");
  else if (input.father) parts.push("father's height");
  if (input.puberty) parts.push('puberty stage');
  return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export interface Teaser {
  /** True when there is an estimate waiting behind the paywall. */
  ready: boolean;
  headline: string;
  /** Today's own numbers, as entered: "165 cm today · 62nd percentile". Null with no measurement. */
  today: string | null;
  /** "Worked out from age 14, height, weight and both parents' heights." */
  basis: string | null;
  method: string | null;
}

export function teaser(s: Subject, sex: Sex | undefined, view: Pick<GrowthView, 'input' | 'prediction'>, unit: 'cm' | 'in'): Teaser {
  const { input, prediction } = view;
  const ready = !!prediction;
  const onChart = !!input && !!sex && input.ageYears >= 2 && input.ageYears <= 20;
  return {
    ready,
    headline: ready ? (s.child ? `${s.name}'s estimate is ready` : 'Your estimate is ready') : s.child ? `Track ${s.name}'s growth` : 'Track your growth',
    today: input ? `${formatHeight(input.heightCm, unit)} today${onChart ? ` · ${formatPercentile(heightPercentile(sex!, input.ageYears, input.heightCm))} percentile` : ''}` : null,
    basis: input ? `Worked out from ${basisWords(input)}.` : null,
    method: prediction ? METHOD_NAME[prediction.method] : null,
  };
}

/**
 * Why this is more than a height calculator, said with the person's own setup. All of it is what the
 * app does: it keeps measuring and works the estimate out again. None of it says anything adds height.
 */
export function calculatorContrast(s: Subject, growing = true): { calculator: string; beanstalk: string } {
  if (!growing) return { calculator: 'A calculator gives one number, once.', beanstalk: 'Beanstalk keeps every measurement, the chart and your daily plan in one place.' };
  return {
    calculator: 'A calculator gives one number, once.',
    beanstalk: s.child
      ? `Beanstalk adds a point every measure day and works ${s.name}'s estimate out again as ${s.name} grows.`
      : 'Beanstalk adds a point every measure day and works your estimate out again as you grow.',
  };
}

/** What the daily plan was built from: the age's published targets and the times just chosen. */
export function planBasis(s: Subject, ageYears: number, plan: DailyPlan): string {
  const parts: string[] = [];
  const range = sleepRangeWords(ageYears);
  if (plan.habits.includes('sleep') && range) parts.push(`${range} of sleep`);
  if (plan.habits.includes('activity')) parts.push(`${activeGoalMinutes(ageYears)} active minutes`);
  const age = ageWords(ageYears);
  if (parts.length === 0) return `Built for ${s.child ? s.name : 'you'} at ${age}.`;
  return `Built for ${age}: ${parts.join(' and ')} a day. For health; nothing here adds height.`;
}

/** How the chosen bedtime sits against the range for the age: "9 h · inside the 8–10 hours for age 14". */
export function sleepLine(ageYears: number, plan: Pick<DailyPlan, 'bedtime' | 'wake'>): string {
  const h = planHours(plan);
  const hours = `${Number.isInteger(h) ? h : h.toFixed(1)} h a night`;
  const range = sleepRangeWords(ageYears);
  return range ? `${hours} · the range for ${ageWords(ageYears)} is ${range}` : hours;
}

/** What three months of use hold for this setup. Dates and counts come from the app's own rules. */
export function nextThreeMonths(s: Subject, beanName: string, lastMeasured: string, every: MeasureEvery, today: string): string[] {
  const days = measureDaysWithin(lastMeasured, every, 3);
  const reachable = [...STAGES].reverse().find((st) => st.days <= 90)!;
  return [
    `${days.length} measure ${days.length === 1 ? 'day' : 'days'}: ${days.map((d) => niceDay(d, today)).join(', ')}`,
    `${s.child ? `${s.name}'s` : 'Your'} estimate worked out again after each one`,
    `A growth curve with ${days.length + 1} points instead of 1`,
    `${beanName} grown from a ${STAGES[1].name} to a ${reachable.name}, with ${reachable.days} check-in days`,
  ];
}

/** What the subscription holds, the first lines in this person's own terms. */
export function includedLines(s: Subject, goalCm: number | null, unit: 'cm' | 'in', plan?: DailyPlan, ageYears?: number): string[] {
  return [
    s.child ? `${s.name}'s adult-height range` : 'Your adult-height range',
    ...(goalCm !== null ? [`How likely ${formatHeight(goalCm, unit)} is`] : []),
    'A new estimate every measure day',
    ...(plan && plan.habits.length > 0 ? [`${s.child ? `${s.name}'s` : 'Your'} daily plan: ${planSummary(plan, ageYears ?? 14)}`] : []),
    'Growth PDF for the doctor',
  ];
}

/** The plan in one line: "sleep 22:00–07:00, 60 active minutes, 3 routines, food log". */
export function planSummary(plan: DailyPlan, ageYears: number): string {
  const routines = plan.habits.filter((h) => h !== 'sleep' && h !== 'activity' && h !== 'food').length;
  return [
    plan.habits.includes('sleep') ? `sleep ${plan.bedtime}–${plan.wake}` : null,
    plan.habits.includes('activity') ? `${activeGoalMinutes(ageYears)} active minutes` : null,
    routines > 0 ? `${routines} ${routines === 1 ? 'routine' : 'routines'}` : null,
    plan.habits.includes('food') ? 'food log' : null,
  ].filter(Boolean).join(', ');
}

interface PlanTerms { price: string; period: Period }

/** The price and how often it is charged, from the store's own price string: "$19.99 per year". */
export function priceLine(p: PlanTerms): string { return `${p.price} per ${p.period}`; }
/** The whole deal in one sentence, shown under the button. */
export function termsLine(p: PlanTerms): string {
  return `${priceLine(p)}. Renews until you cancel.`;
}
