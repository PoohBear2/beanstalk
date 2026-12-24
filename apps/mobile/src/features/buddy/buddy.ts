import { BEANS, LEAVES, MAX_STAGE, WEARS, type BeanId, type LeafId, type Mood, type WearId } from './art';

/**
 * The beanstalk grows with the days someone has checked in, counted over all time. A missed day or a
 * broken streak never shrinks it: the count only goes up. It says nothing about the person's own height.
 */
export const STAGES = [
  { name: 'Seed', days: 0 },
  { name: 'Sprout', days: 1 },
  { name: 'Seedling', days: 3 },
  { name: 'Young vine', days: 7 },
  { name: 'Vine', days: 14 },
  { name: 'Tall stalk', days: 30 },
  { name: 'Beanstalk', days: 60 },
] as const satisfies readonly { name: string; days: number }[];

/** The stage reached after this many check-in days. */
export function stageFor(days: number): number {
  const n = Number.isFinite(days) ? Math.floor(days) : 0;
  let stage = 0;
  for (let i = 0; i <= MAX_STAGE; i++) if (n >= (STAGES[i] as (typeof STAGES)[number]).days) stage = i;
  return stage;
}

export interface Growth {
  stage: number;
  name: string;
  days: number;
  /** The stage after this one and how many more check-in days it takes; null once fully grown. */
  next: { name: string; daysLeft: number } | null;
  /** How far along from this stage to the next, 0 to 1 (1 when fully grown). */
  fraction: number;
}

export function growth(daysIn: number): Growth {
  const days = Math.max(0, Number.isFinite(daysIn) ? Math.floor(daysIn) : 0);
  const stage = stageFor(days);
  const here = STAGES[stage] as (typeof STAGES)[number];
  const after = STAGES[stage + 1];
  if (!after) return { stage, name: here.name, days, next: null, fraction: 1 };
  return { stage, name: here.name, days, next: { name: after.name, daysLeft: after.days - days }, fraction: (days - here.days) / (after.days - here.days) };
}

/** One line on what comes next, in plain words. */
export function nextLine(g: Growth, name: string): string {
  if (!g.next) return `${name} is fully grown. Sky high.`;
  const n = g.next.daysLeft;
  return `${n} more check-in ${n === 1 ? 'day' : 'days'} until ${name} is a ${g.next.name}.`;
}

export function moodFor(s: { checkedInToday: boolean; atRisk: boolean }): Mood {
  return s.checkedInToday ? 'cheer' : s.atRisk ? 'calm' : 'happy';
}

/** How one profile's beanstalk looks, and the last stage its owner has seen it reach. */
export interface Look { name: string; bean: BeanId; leaf: LeafId; wear: WearId; seen: number }
/** Not a stage name, so "Beanie grew into a Sprout" reads right. */
export const DEFAULT_NAME = 'Beanie';
export const NAME_MAX = 14;
export const DEFAULT_LOOK: Look = { name: DEFAULT_NAME, bean: 'butter', leaf: 'green', wear: 'none', seen: 0 };

/** A name as typed, tidied: one line, single spaces, at most NAME_MAX characters. Empty stays empty. */
export function tidyName(raw: string): string {
  return Array.from(raw.replace(/\s+/g, ' ').trimStart()).slice(0, NAME_MAX).join('');
}

const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/** Reads a saved look, falling back to the default for anything missing or not understood. */
export function parseLook(raw: string | null | undefined): Look {
  let v: Record<string, unknown> = {};
  try { const j: unknown = raw ? JSON.parse(raw) : null; if (j && typeof j === 'object' && !Array.isArray(j)) v = j as Record<string, unknown>; } catch { /* default */ }
  const name = typeof v.name === 'string' ? tidyName(v.name).trim() : '';
  const seen = typeof v.seen === 'number' && Number.isFinite(v.seen) ? Math.max(0, Math.min(MAX_STAGE, Math.floor(v.seen))) : 0;
  return {
    name: name || DEFAULT_NAME,
    bean: has(BEANS, v.bean) ? v.bean : DEFAULT_LOOK.bean,
    leaf: has(LEAVES, v.leaf) ? v.leaf : DEFAULT_LOOK.leaf,
    wear: has(WEARS, v.wear) ? v.wear : DEFAULT_LOOK.wear,
    seen,
  };
}

export const lookKey = (profileId: number): string => `buddy:${profileId}`;
