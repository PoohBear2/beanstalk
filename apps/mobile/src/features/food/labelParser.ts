import type { StoredPer100g } from './types';

/**
 * Reads a US Nutrition Facts panel from text recognised on the phone. Pure and forgiving: OCR
 * confuses O with 0 and l with 1, writes µg as "mcg" or "ug", and breaks lines between a label
 * and its value. Amounts are per serving, as printed.
 *
 * When a nutrient is printed only as % Daily Value, the amount is worked out from the FDA Daily
 * Values for adults and children 4 and older, 21 CFR 101.9(c)(8)(iv): calcium 1300 mg, iron 18 mg,
 * vitamin D 20 µg. (Labels printed before the 2016 rule used 1000 mg, 18 mg and 400 IU; those
 * labels are no longer permitted on US packs, so the current values are used.)
 */
export const FDA_DAILY_VALUES = { calcium_mg: 1300, iron_mg: 18, vitd_ug: 20 } as const;
/** 1 µg vitamin D = 40 IU (21 CFR 101.9(c)(8)(iv), footnote on vitamin D units). */
const IU_PER_UG_VITAMIN_D = 40;

export type LabelField = 'servingGrams' | 'protein_g' | 'calcium_mg' | 'iron_mg' | 'vitd_ug' | 'fat_g' | 'carb_g' | 'fiber_g' | 'energy_kcal';
type PercentField = keyof typeof FDA_DAILY_VALUES;

export interface LabelFacts {
  /** Per serving. A key that is not there was not read. */
  values: Partial<Record<LabelField, number>>;
  /** 'g' or 'ml' as printed for the serving size. */
  servingUnit: 'g' | 'ml' | null;
  /** Fields worked out from % Daily Value. */
  fromPercent: PercentField[];
  /** The growth fields a person should check because they were not read. */
  missing: LabelField[];
}

const CHECKED: readonly LabelField[] = ['servingGrams', 'protein_g', 'calcium_mg', 'iron_mg', 'vitd_ug'];
/** Largest believable value per serving; anything above is an OCR error and is dropped. */
const MAX: Readonly<Record<LabelField, number>> = { servingGrams: 2000, protein_g: 150, calcium_mg: 3000, iron_mg: 100, vitd_ug: 250, fat_g: 300, carb_g: 500, fiber_g: 100, energy_kcal: 5000 };

/** Digits as OCR may give them: o for 0; i, l, | for 1. Text is lower-cased before matching. */
const NUM = '(?<![a-z0-9.])(<\\s*|less than\\s*)?([\\doil|]+(?:[.,][\\doil|]+)?)';
const UNITS = { g: 'g', mg: 'mg', ug: '(?:mcg|µg|μg|ug)', iu: 'iu', percent: '%', serving: '(g|ml)' } as const;

/**
 * The number in an OCR token, or null when it is not one. Before a unit, "o" is 0 and "l" is 1.
 * `strict` (no unit follows) wants a real digit, or two or more of o/l as in "lo" for 10.
 */
function toNumber(token: string, less: boolean, strict = false): number | null {
  // With no real digit in it, a token is a number only when it is all o and l ("lo" is 10); "oil" is a word.
  if (!/\d/.test(token) && !(strict ? /^[ol|]{2,}$/ : /^[ol|]+$/).test(token)) return null;
  const n = Number(token.replace(/o/g, '0').replace(/[il|]/g, '1').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  return less ? n / 2 : n; // "<1 g" is read as half of it
}

/** Where the next label starts: nothing after this belongs to the label being read. */
const NEXT_LABEL = /[•·*]|\b(?:vitamin|calcium|iron|potassium|protein|sodium|total|dietary|includes|incl|cholesterol|saturated|trans|sugars?|calories|serving|amount)\b/;

function normalise(input: string | readonly string[]): string {
  const raw = typeof input === 'string' ? input : input.join('\n');
  return raw.toLowerCase().replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n');
}

/** The rest of the label's line (up to the next label on it), and the line after. */
function after(text: string, end: number): { same: string; next: string } {
  const rest = text.slice(end);
  const nl = rest.indexOf('\n');
  let same = nl === -1 ? rest : rest.slice(0, nl);
  const cut = NEXT_LABEL.exec(same);
  if (cut) same = same.slice(0, cut.index);
  const tail = nl === -1 ? '' : rest.slice(nl + 1);
  const nl2 = tail.indexOf('\n');
  return { same, next: nl2 === -1 ? tail : tail.slice(0, nl2) };
}

/**
 * The first value with `unit` after any match of `label`: on the same line, or alone at the start
 * of the next line (a line break between label and value). `anywhereNext` also accepts it later in
 * the next line (the serving size, whose household measure comes first).
 */
function read(text: string, label: RegExp, unit: string, opts: { anywhereNext?: boolean } = {}): { value: number; unit: string } | null {
  const sameRe = new RegExp(`${NUM}\\s?${unit}(?![a-z])`);
  const nextRe = new RegExp(`${opts.anywhereNext ? '' : '^\\s*'}${NUM}\\s?${unit}(?![a-z])`);
  for (const m of text.matchAll(new RegExp(label.source, 'g'))) {
    const { same, next } = after(text, m.index + m[0].length);
    const hit = sameRe.exec(same) ?? (same.replace(/[\s:.()\-]/g, '') === '' || opts.anywhereNext ? nextRe.exec(next) : null);
    if (!hit) continue;
    const value = toNumber(hit[2]!, hit[1] !== undefined);
    if (value !== null) return { value, unit: hit[3] ?? unit };
  }
  return null;
}

const LABELS = {
  serving: /serving size|serv\. size|serv size/,
  protein: /protein/,
  calcium: /calcium|calc\./,
  iron: /\biron/,
  vitd: /vitamin d|vit\.? d\b/,
  fat: /total fat/,
  carb: /total carb[a-z.]*/,
  fiber: /(?:dietary )?fib(?:er|re)/,
  // Not "calories from fat", and not the footnote "2,000 calories a day".
  energy: /calories(?! from| a day)/,
} as const;

export function parseNutritionLabel(input: string | readonly string[]): LabelFacts {
  const text = normalise(input);
  const values: Partial<Record<LabelField, number>> = {};
  const fromPercent: PercentField[] = [];
  let servingUnit: 'g' | 'ml' | null = null;
  const put = (field: LabelField, v: number | null | undefined): boolean => {
    if (v === null || v === undefined || !(v >= 0) || v > MAX[field]) return false;
    values[field] = Math.round(v * 100) / 100;
    return true;
  };

  const serving = read(text, LABELS.serving, UNITS.serving, { anywhereNext: true });
  if (serving && serving.value > 0 && put('servingGrams', serving.value)) servingUnit = serving.unit === 'ml' ? 'ml' : 'g';

  put('protein_g', read(text, LABELS.protein, UNITS.g)?.value);
  put('fat_g', read(text, LABELS.fat, UNITS.g)?.value);
  put('carb_g', read(text, LABELS.carb, UNITS.g)?.value);
  put('fiber_g', read(text, LABELS.fiber, UNITS.g)?.value);

  const percent = (field: PercentField, label: RegExp) => {
    const p = read(text, label, UNITS.percent);
    if (p && p.value <= 1000 && put(field, (p.value / 100) * FDA_DAILY_VALUES[field])) fromPercent.push(field);
  };
  if (!put('calcium_mg', read(text, LABELS.calcium, UNITS.mg)?.value)) percent('calcium_mg', LABELS.calcium);
  if (!put('iron_mg', read(text, LABELS.iron, UNITS.mg)?.value)) percent('iron_mg', LABELS.iron);
  const iu = read(text, LABELS.vitd, UNITS.iu)?.value;
  if (!put('vitd_ug', read(text, LABELS.vitd, UNITS.ug)?.value) && !put('vitd_ug', iu === undefined ? null : iu / IU_PER_UG_VITAMIN_D)) percent('vitd_ug', LABELS.vitd);

  // Energy has no unit on the panel: the number must follow the word directly, or stand alone on the next line.
  for (const m of text.matchAll(new RegExp(LABELS.energy.source, 'g'))) {
    const { same, next } = after(text, m.index + m[0].length);
    const hit = new RegExp(`^[\\s:.]*${NUM}(?![a-z%\\d])`).exec(same) ?? (same.trim() === '' ? new RegExp(`^\\s*${NUM}\\s*$`).exec(next) : null);
    const value = hit ? toNumber(hit[2]!, false, true) : null;
    if (value !== null && put('energy_kcal', value)) break;
  }

  return { values, servingUnit, fromPercent, missing: CHECKED.filter((f) => values[f] === undefined) };
}

/** The label's per-serving nutrients in the app's record (the serving size is not a nutrient). */
export function labelNutrients(values: LabelFacts['values']): StoredPer100g {
  const { servingGrams: _serving, ...nutrients } = values;
  return nutrients;
}
