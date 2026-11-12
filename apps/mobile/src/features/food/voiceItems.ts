import { parseFoodPhrase, type ParsedFood } from '@beanstalk/nutrition';
import { shownPortions, type AmountValue } from './portions';
import type { Food, FoodPortion } from './types';
import { guessPortion } from './voiceMatch';

/** Where foods and portions come from: the food database service in the app, the test database in tests. */
export interface FoodLookup {
  search(text: string, limit: number): Promise<Food[]>;
  portions(foodId: number): Promise<FoodPortion[]>;
}

/** One thing a person said, matched to a food and an amount, shown for confirming before it is saved. */
export interface VoiceItem {
  key: string;
  parsed: ParsedFood;
  /** The words as heard, for the row's label: "2 eggs". */
  said: string;
  /** Best match, or null when nothing in the database fits. */
  food: Food | null;
  /** Other matches the person can switch to. */
  others: Food[];
  portions: FoodPortion[];
  value: AmountValue;
}

const OTHERS = 3;

function saidText(p: ParsedFood): string {
  const q = Number.isInteger(p.quantity) ? String(p.quantity) : String(Math.round(p.quantity * 100) / 100);
  return [p.quantity === 1 && !p.unit ? '' : q, p.unit ?? '', p.food].filter((s) => s !== '').join(' ');
}

async function withFood(base: Pick<VoiceItem, 'key' | 'parsed' | 'said'>, food: Food, others: Food[], lookup: FoodLookup): Promise<VoiceItem> {
  const portions = shownPortions(await lookup.portions(food.id));
  const guess = guessPortion(base.parsed, portions);
  return { ...base, food, others, portions, value: { index: guess.index, quantity: guess.quantity, gramsText: guess.grams === null ? '' : String(guess.grams) } };
}

/** "two eggs and toast" -> one item per food, each with its best match and a guessed amount. */
export async function matchPhrase(text: string, lookup: FoodLookup): Promise<VoiceItem[]> {
  const out: VoiceItem[] = [];
  for (const [i, parsed] of parseFoodPhrase(text).entries()) {
    const base = { key: `${i}-${parsed.food}`, parsed, said: saidText(parsed) };
    const found = await lookup.search(parsed.food, OTHERS + 1);
    const best = found[0];
    out.push(best ? await withFood(base, best, found.slice(1), lookup) : { ...base, food: null, others: [], portions: [], value: { index: 0, quantity: 1, gramsText: '' } });
  }
  return out;
}

/** The same item with another of its matches chosen; the amount is guessed again for the new food. */
export async function chooseOther(item: VoiceItem, food: Food, lookup: FoodLookup): Promise<VoiceItem> {
  const others = [...(item.food ? [item.food] : []), ...item.others.filter((f) => f.id !== food.id)];
  return withFood(item, food, others, lookup);
}
