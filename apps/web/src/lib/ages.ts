/** Data for the /average-height/[age]-year-old-[boy|girl]/ pages, all from the CDC 2000 table. */
import { heightAtZ, type Sex } from '@beanstalk/engine';

export const AGE_MIN = 2;
export const AGE_MAX = 20;

/** z-scores of the percentiles printed on CDC charts. */
export const PERCENTILES = [
  { p: 3, z: -1.880794 },
  { p: 10, z: -1.281552 },
  { p: 25, z: -0.67449 },
  { p: 50, z: 0 },
  { p: 75, z: 0.67449 },
  { p: 90, z: 1.281552 },
  { p: 97, z: 1.880794 },
] as const;

export type Band = 'early-childhood' | 'pre-puberty' | 'puberty' | 'late-teens';

export interface AgePage { sex: Sex; age: number; slug: string; word: 'boy' | 'girl' }

export const sexWord = (sex: Sex): 'boy' | 'girl' => (sex === 'male' ? 'boy' : 'girl');

export function ageSlug(sex: Sex, age: number): string {
  return `${age}-year-old-${sexWord(sex)}`;
}

export function agePath(sex: Sex, age: number): string {
  return `/average-height/${ageSlug(sex, age)}/`;
}

/** All 38 pages: ages 2 to 20, boys and girls. */
export function agePages(): AgePage[] {
  const out: AgePage[] = [];
  for (const sex of ['male', 'female'] as const) {
    for (let age = AGE_MIN; age <= AGE_MAX; age++) out.push({ sex, age, slug: ageSlug(sex, age), word: sexWord(sex) });
  }
  return out;
}

export function parseAgeSlug(slug: string): { sex: Sex; age: number } | null {
  const m = /^(\d{1,2})-year-old-(boy|girl)$/.exec(slug);
  if (!m) return null;
  const age = Number(m[1]);
  if (age < AGE_MIN || age > AGE_MAX) return null;
  return { sex: m[2] === 'boy' ? 'male' : 'female', age };
}

export function percentileRows(sex: Sex, age: number): { p: number; cm: number }[] {
  return PERCENTILES.map(({ p, z }) => ({ p, cm: heightAtZ(sex, age, z) }));
}

export const medianCm = (sex: Sex, age: number): number => heightAtZ(sex, age, 0);

/** Change in the CDC median over the year before and the year after this birthday, cm. */
export function yearlyGrowth(sex: Sex, age: number): { before: number | null; after: number | null } {
  return {
    before: age > AGE_MIN ? medianCm(sex, age) - medianCm(sex, age - 1) : null,
    after: age < AGE_MAX ? medianCm(sex, age + 1) - medianCm(sex, age) : null,
  };
}

/** The year of age in which the CDC median rises fastest after early childhood. */
export function fastestTeenYear(sex: Sex): { fromAge: number; cm: number } {
  let best = { fromAge: 8, cm: 0 };
  for (let a = 8; a < AGE_MAX; a++) {
    const cm = medianCm(sex, a + 1) - medianCm(sex, a);
    if (cm > best.cm) best = { fromAge: a, cm };
  }
  return best;
}

/**
 * Age bands. Puberty usually starts between 8 and 13 in girls and 9 and 14 in boys
 * (Pediatric Endocrine Society), so the puberty band opens at the early limit.
 */
export function band(sex: Sex, age: number): Band {
  if (age <= 4) return 'early-childhood';
  const pubertyFrom = sex === 'female' ? 8 : 9;
  const lateFrom = sex === 'female' ? 15 : 17;
  if (age < pubertyFrom) return 'pre-puberty';
  if (age < lateFrom) return 'puberty';
  return 'late-teens';
}

export function neighbours(sex: Sex, age: number): { prev: AgePage | null; next: AgePage | null; other: AgePage } {
  const make = (s: Sex, a: number): AgePage => ({ sex: s, age: a, slug: ageSlug(s, a), word: sexWord(s) });
  return {
    prev: age > AGE_MIN ? make(sex, age - 1) : null,
    next: age < AGE_MAX ? make(sex, age + 1) : null,
    other: make(sex === 'male' ? 'female' : 'male', age),
  };
}

/** First birthday after which the CDC median gains less than `cm` in the following year. */
export function ageWhenMedianGainUnder(sex: Sex, cm: number): number {
  for (let a = 10; a < AGE_MAX; a++) {
    if (medianCm(sex, a + 1) - medianCm(sex, a) < cm) return a;
  }
  return AGE_MAX;
}
