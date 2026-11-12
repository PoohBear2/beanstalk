import { ASSUMED } from './assumptions';

/**
 * Rule-based reading of a spoken or typed food phrase. No model, no network.
 * "two eggs and a slice of toast" -> [{ quantity: 2, food: 'eggs' }, { quantity: 1, unit: 'slice', food: 'toast' }]
 * The food words are left as spoken; matching them to the database is the search's job.
 */
export type Unit =
  | 'cup' | 'slice' | 'piece' | 'bowl' | 'glass' | 'tbsp' | 'tsp' | 'oz' | 'g' | 'ml' | 'handful'
  | 'can' | 'bottle' | 'scoop' | 'serving' | 'plate';

export interface ParsedFood {
  quantity: number;
  unit?: Unit;
  food: string;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
/** Words for a part of one: "half", "a quarter", "two thirds". */
const PART_WORDS: Record<string, number> = {
  half: 1 / 2, halves: 1 / 2, quarter: 1 / 4, quarters: 1 / 4, third: 1 / 3, thirds: 1 / 3,
};
const UNITS: Record<string, Unit> = {
  cup: 'cup', cups: 'cup',
  slice: 'slice', slices: 'slice',
  piece: 'piece', pieces: 'piece',
  bowl: 'bowl', bowls: 'bowl',
  glass: 'glass', glasses: 'glass',
  tbsp: 'tbsp', tbsps: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
  tsp: 'tsp', tsps: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  oz: 'oz', ounce: 'oz', ounces: 'oz',
  g: 'g', gram: 'g', grams: 'g',
  ml: 'ml', milliliter: 'ml', milliliters: 'ml', millilitre: 'ml', millilitres: 'ml',
  handful: 'handful', handfuls: 'handful',
  can: 'can', cans: 'can',
  bottle: 'bottle', bottles: 'bottle',
  scoop: 'scoop', scoops: 'scoop',
  serving: 'serving', servings: 'serving',
  plate: 'plate', plates: 'plate',
};
const UNICODE_FRACTIONS: Record<string, string> = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' };
const CONNECTORS = new Set([',', 'and', 'with', 'plus', 'then']);
/** Words with no meaning for the log, dropped wherever they are. */
const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'like', 'also', 'please']);
/** Words skipped in front of a quantity or a food. */
const LEAD_WORDS = new Set(['some', 'the', 'my', 'about', 'around', 'roughly', 'maybe', 'just', 'of']);
/** Foods whose name contains "and"; they are kept whole. */
const AND_FOODS = [
  'mac and cheese', 'macaroni and cheese', 'peanut butter and jelly', 'pb and j', 'half and half', 'fish and chips',
  'rice and beans', 'beans and rice', 'cookies and cream', 'biscuits and gravy', 'sweet and sour', 'surf and turf',
];
/** "ham and cheese sandwich": two fillings named before one of these stay one food. */
const FILLED_DISHES = 'sandwich|sandwiches|omelet|omelette|pizza|wrap|burrito|quesadilla|panini|sub|toastie|bagel|croissant';
/** Size words skipped when they stand before a unit: "a big bowl of". */
const SIZE_WORDS = new Set(['big', 'large', 'small', 'little', 'medium', 'huge', 'tiny', 'heaping', 'full']);
const JOIN = '\u0001';

const NUMERIC = /^\d+(?:\.\d+)?$/;
const FRACTION = /^(\d+)\/(\d+)$/;

function normalise(text: string): string {
  let s = text.toLowerCase();
  for (const [ch, frac] of Object.entries(UNICODE_FRACTIONS)) s = s.split(ch).join(` ${frac} `);
  s = s
    .replace(/[’`]/g, "'")
    .replace(/&|\+|;/g, ' , ')
    .replace(/,/g, ' , ')
    .replace(/-/g, ' ')
    .replace(/\.(?!\d)/g, ' ') // full stops, but not the point in 1.5
    .replace(/[^a-z0-9%/.',\s]/g, ' ')
    .replace(/(\d)\s*percent\b/g, '$1%')
    .replace(/\b(one|two)\s+percent\b/g, (_, w: string) => `${NUMBER_WORDS[w]}%`)
    .replace(/(\d)(g|ml|oz|tbsp|tsp|cups?|grams?|ounces?)\b/g, '$1 $2')
    .replace(/\b(?:for|at) (?:breakfast|lunch|dinner|supper|a snack|snack)\b/g, ' ')
    .replace(/\b(?:i|we) (?:just |also )?(?:had|ate|drank|have|got|eaten)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const phrase of AND_FOODS) s = s.split(phrase).join(phrase.split(' ').join(JOIN));
  s = s.replace(new RegExp(`\\b([a-z']+) and ([a-z']+) (${FILLED_DISHES})\\b`, 'g'), (whole, a: string, b: string, dish: string) =>
    isQuantityWord(a) || isQuantityWord(b) || a in UNITS ? whole : `${a}${JOIN}and${JOIN}${b} ${dish}`,
  );
  return s;
}

function isQuantityWord(w: string): boolean {
  return w === 'a' || w === 'an' || w in NUMBER_WORDS || w in PART_WORDS || w === 'couple' || w === 'few' || w === 'dozen';
}

/** True when the tokens at i are "and a half", "and a quarter", or "and half" joined to the number or unit before them. */
function isAndAPart(tokens: readonly string[], i: number): boolean {
  if (tokens[i] !== 'and') return false;
  const prev = tokens[i - 1];
  if (prev === undefined) return false;
  const prevIsNumber = NUMERIC.test(prev) || prev in NUMBER_WORDS;
  const next = tokens[i + 1];
  const after = tokens[i + 2];
  if ((next === 'a' || next === 'an') && after !== undefined && after in PART_WORDS) {
    // "half a dozen"/"half a banana" after "and a"? No: "and a half" is followed by the unit or food, never by "a".
    return prevIsNumber || prev in UNITS;
  }
  return prevIsNumber && next !== undefined && next in PART_WORDS && tokens[i + 2] !== 'a' && tokens[i + 2] !== 'an';
}

function splitSegments(tokens: readonly string[]): string[][] {
  const segments: string[][] = [];
  let current: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (CONNECTORS.has(t) && !isAndAPart(tokens, i)) {
      segments.push(current);
      current = [];
    } else if (!FILLERS.has(t)) {
      current.push(t);
    }
  }
  segments.push(current);
  return segments.filter((s) => s.length > 0);
}

/** Reads "and a half" / "and a quarter" at i. Returns the part and how many tokens it took. */
function readAndAPart(t: readonly string[], i: number): { part: number; taken: number } | null {
  if (t[i] !== 'and') return null;
  const hasArticle = t[i + 1] === 'a' || t[i + 1] === 'an';
  const word = t[i + (hasArticle ? 2 : 1)];
  const part = word === undefined ? undefined : PART_WORDS[word];
  return part === undefined ? null : { part, taken: hasArticle ? 3 : 2 };
}

/** Reads a quantity at the start of t. `next` is the index after it; `quantity` is undefined when there is none. */
function readQuantity(t: readonly string[], start: number): { quantity: number | undefined; next: number } {
  let i = start;
  let q: number | undefined;
  const tok = t[i];
  if (tok === undefined) return { quantity: undefined, next: i };
  const frac = FRACTION.exec(tok);

  if (NUMERIC.test(tok)) {
    q = Number(tok);
    i++;
    const mixed = t[i] === undefined ? null : FRACTION.exec(t[i]!);
    if (mixed) {
      q += Number(mixed[1]) / Number(mixed[2]);
      i++;
    }
  } else if (frac) {
    q = Number(frac[1]) / Number(frac[2]);
    i++;
  } else if (tok in NUMBER_WORDS) {
    q = NUMBER_WORDS[tok]!;
    i++;
    const part = t[i] === undefined ? undefined : PART_WORDS[t[i]!];
    if (part !== undefined) {
      q *= part; // "three quarters", "two thirds"
      i++;
    }
  } else if (tok === 'a' || tok === 'an') {
    q = 1;
    i++;
    const after = t[i];
    if (after !== undefined && after in PART_WORDS) {
      q = PART_WORDS[after]!; // "a half", "a quarter", "a third"
      i++;
    } else if (after === 'couple') {
      q = 2;
      i++;
    } else if (after === 'few') {
      q = ASSUMED.aFew;
      i++;
    }
  } else if (tok in PART_WORDS) {
    q = PART_WORDS[tok]!; // "half a banana", "quarter of a pizza"
    i++;
  } else if (tok === 'couple') {
    q = 2;
    i++;
  } else if (tok === 'few') {
    q = ASSUMED.aFew;
    i++;
  } else if (tok === 'dozen') {
    q = 12;
    i++;
  } else {
    return { quantity: undefined, next: i };
  }

  const plus = readAndAPart(t, i);
  if (plus) {
    q += plus.part; // "two and a half"
    i += plus.taken;
  }
  if (t[i] === 'of') i++;
  if ((t[i] === 'a' || t[i] === 'an') && t[i + 1] !== undefined) i++; // "half a banana", "half of a cup"
  if (t[i] === 'dozen') {
    q *= 12; // "half a dozen", "two dozen"
    i++;
  }
  return { quantity: q, next: i };
}

/** "one apple one banana": a number after a food word starts the next item. Returns where, or -1. */
function nextItemStart(t: readonly string[], foodStart: number): number {
  for (let j = foodStart + 1; j < t.length - 1; j++) {
    const tok = t[j]!;
    if (NUMERIC.test(tok) || FRACTION.test(tok) || tok in NUMBER_WORDS) return j;
  }
  return -1;
}

function parseSegment(t: readonly string[]): ParsedFood[] {
  let i = 0;
  while (t[i] !== undefined && LEAD_WORDS.has(t[i]!)) i++;
  const read = readQuantity(t, i);
  let quantity = read.quantity;
  i = read.next;

  let unit: Unit | undefined;
  if (t[i] !== undefined && SIZE_WORDS.has(t[i]!) && t[i + 1] !== undefined && t[i + 1]! in UNITS) i++;
  const maybeUnit = t[i] === undefined ? undefined : UNITS[t[i]!];
  // A unit needs a number before it or "of" after it; otherwise "glass noodles" would lose its glass.
  if (maybeUnit !== undefined && (quantity !== undefined || t[i + 1] === 'of')) {
    unit = maybeUnit;
    i++;
    const plus = readAndAPart(t, i);
    if (plus) {
      quantity = (quantity ?? 1) + plus.part; // "a cup and a half of milk"
      i += plus.taken;
    }
  }
  while (t[i] !== undefined && LEAD_WORDS.has(t[i]!)) i++;
  if (unit !== undefined && (t[i] === 'a' || t[i] === 'an')) i++;

  const split = nextItemStart(t, i);
  const rest = split === -1 ? [] : parseSegment(t.slice(split));
  const words = split === -1 ? t.slice(i) : t.slice(i, split);
  const food = words.join(' ').split(JOIN).join(' ').replace(/^'+|'+$/g, '').trim();
  if (food === '') return rest;
  const q = quantity !== undefined && Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  return [unit === undefined ? { quantity: q, food } : { quantity: q, unit, food }, ...rest];
}

export function parseFoodPhrase(text: string): ParsedFood[] {
  const tokens = normalise(text).split(' ').filter((t) => t !== '' && t !== '.' && t !== "'" && t !== '/');
  const out: ParsedFood[] = [];
  for (const segment of splitSegments(tokens)) out.push(...parseSegment(segment));
  return out;
}
