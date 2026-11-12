/**
 * Everyday words -> the wording of the food database (USDA FNDDS). FNDDS says "Bread, white,
 * toasted" and "Potato, french fries"; a teenager types "toast" and "fries".
 * Keys are lower-case words separated by single spaces. A key that maps to itself protects a
 * phrase from a shorter key inside it ("french toast" is not "french bread toasted").
 */
export const SYNONYMS: Readonly<Record<string, string>> = {
  toast: 'bread toasted',
  'french toast': 'french toast',
  'toast sticks': 'french toast sticks',
  fries: 'french fries',
  'french fries': 'french fries',
  soda: 'soft drink',
  pop: 'soft drink',
  coke: 'soft drink cola',
  cola: 'soft drink cola',
  pepsi: 'soft drink cola',
  sprite: 'soft drink fruit flavored',
  'pb and j': 'peanut butter jelly sandwich',
  pbj: 'peanut butter jelly sandwich',
  'peanut butter and jelly': 'peanut butter jelly sandwich',
  pb: 'peanut butter',
  'mac and cheese': 'macaroni cheese',
  'mac n cheese': 'macaroni cheese',
  'macaroni and cheese': 'macaroni cheese',
  oj: 'orange juice',
  chips: 'potato chips',
  'tortilla chips': 'tortilla chips',
  'chocolate chips': 'chocolate chips',
  burger: 'hamburger',
  'veggie burger': 'veggie burger',
  'hot dog': 'hot dog sandwich',
  hotdog: 'hot dog sandwich',
  'hot dogs': 'hot dog sandwich',
  nuggets: 'chicken nuggets',
  'chicken nuggets': 'chicken nuggets',
  tenders: 'chicken tenders',
  'chicken tenders': 'chicken tenders',
  'chicken strips': 'chicken tenders',
  'chicken fingers': 'chicken tenders',
  sub: 'submarine sandwich',
  'grilled cheese': 'grilled cheese sandwich',
  milkshake: 'milk shake',
  shake: 'milk shake',
  yoghurt: 'yogurt',
  'granola bar': 'cereal granola bar',
  gatorade: 'sports drink',
  powerade: 'sports drink',
  'iced tea': 'tea iced',
  'ice tea': 'tea iced',
  cocoa: 'hot chocolate',
  donut: 'doughnut',
  donuts: 'doughnuts',
  'tater tots': 'potato tots',
  'hash browns': 'potato hash brown',
  hashbrowns: 'potato hash brown',
  'mashed potatoes': 'potato mashed',
  'mashed potato': 'potato mashed',
  'baked potato': 'potato baked',
  'scrambled eggs': 'egg scrambled',
  'scrambled egg': 'egg scrambled',
  'boiled egg': 'egg boiled',
  'boiled eggs': 'egg boiled',
  'fried egg': 'egg fried',
  'fried eggs': 'egg fried',
  steak: 'beef steak',
  jello: 'gelatin dessert',
  veggies: 'classic mixed vegetables',
  egg: 'egg whole cooked',
  eggs: 'egg whole cooked',
  salmon: 'fish salmon',
  tuna: 'fish tuna',
  'tuna salad': 'tuna salad',
  'tuna sandwich': 'tuna salad sandwich',
  tofu: 'soybean curd',
  catsup: 'ketchup',
  'string cheese': 'cheese mozzarella',
  mayo: 'mayonnaise',
  ranch: 'ranch dressing',
  bbq: 'barbecue',
  'pop tart': 'breakfast tart',
  'pop tarts': 'breakfast tart',
  poptart: 'breakfast tart',
  poptarts: 'breakfast tart',
  'egg roll': 'egg roll',
  'egg salad': 'egg salad',
  'egg sandwich': 'egg sandwich',
  'egg whites': 'egg white',
  'egg white': 'egg white',
  'egg noodles': 'egg noodles',
  'pop corn': 'popcorn',
};

/** Words that carry no meaning for a search. FNDDS descriptions rarely need them to match. */
const STOP_WORDS = new Set(['a', 'an', 'the', 'with', 'and', 'of', 'some', 'my', 'n']);
const MAX_KEY_WORDS = Math.max(...Object.keys(SYNONYMS).map((k) => k.split(' ').length));

/** Lower-case words of what was typed. "&" reads as "and"; apostrophes are dropped. */
export function words(text: string): string[] {
  return text.toLowerCase().replace(/&/g, ' and ').replace(/['’`]/g, '').split(/[^a-z0-9]+/).filter((w) => w !== '');
}

/** What was typed, with stop words removed: the plain search. */
export function plainQuery(text: string): string {
  return words(text).filter((w) => !STOP_WORDS.has(w)).join(' ');
}

/**
 * What was typed, reworded for the food database. The longest known phrase wins at each position,
 * so "french toast" stays and "toast" alone becomes "bread toasted".
 */
export function expandQuery(text: string): string {
  const w = words(text);
  const out: string[] = [];
  for (let i = 0; i < w.length; ) {
    let hit = 0;
    for (let n = Math.min(MAX_KEY_WORDS, w.length - i); n >= 1; n--) {
      const to = SYNONYMS[w.slice(i, i + n).join(' ')];
      if (to !== undefined) {
        out.push(to);
        hit = n;
        break;
      }
    }
    if (hit === 0) {
      if (!STOP_WORDS.has(w[i]!)) out.push(w[i]!);
      hit = 1;
    }
    i += hit;
  }
  return out.join(' ');
}

/** WWEIA food category numbers that are never shown: beer, wine, liquor; baby foods, infant formula, human milk. */
const HIDDEN_WWEIA: readonly (readonly [number, number])[] = [[7502, 7506], [9002, 9602]];
/** Belt and braces for rows with no category number, and for products sold by their energy content. */
const HIDDEN_CATEGORY = /^(baby |formula,|human milk|beer$|wine$|liquor and cocktails$)/i;
const HIDDEN_DESCRIPTION = /\b(nonalcoholic|alcoholic|infant formula|baby food|calories?)\b/i; // safety-scan: filter, never shown

export interface HideCheck {
  description: string;
  category?: string | null;
  wweiaCode?: number | null;
}

/** True for a food this app does not offer: alcohol, baby food, infant formula, and "reduced calorie" products. */
export function isHidden(food: HideCheck): boolean {
  const code = food.wweiaCode;
  if (typeof code === 'number' && HIDDEN_WWEIA.some(([lo, hi]) => code >= lo && code <= hi)) return true;
  if (food.category && HIDDEN_CATEGORY.test(food.category)) return true;
  return HIDDEN_DESCRIPTION.test(food.description);
}

export function visibleFoods<T extends HideCheck>(foods: readonly T[]): T[] {
  return foods.filter((f) => !isHidden(f));
}
