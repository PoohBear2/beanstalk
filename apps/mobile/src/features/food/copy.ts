import type { Meal } from '@beanstalk/db';
import type { AdditionOption, FoodGroup, ForgottenFood, Gap, HandCueKey, NutrientKey, Rating } from '@beanstalk/nutrition';
import { clockLabel } from './days';
import type { DrinkOption } from './quickAdds';

/** Every word the food feature shows. One short sentence per element; amounts, never verdicts. */
export const MEAL_LABEL: Record<Meal, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' };

export const GROUP_LABEL: Record<FoodGroup, string> = { fruit: 'Fruit', vegetables: 'Vegetables', grains: 'Grains', protein: 'Protein foods', dairy: 'Dairy' };
/** Fruit, vegetables and dairy are counted in cups; grains and protein foods in ounces. */
export const GROUP_UNIT: Record<FoodGroup, string> = { fruit: 'cups', vegetables: 'cups', grains: 'oz', protein: 'oz', dairy: 'cups' };

export const NUTRIENT_LABEL: Record<NutrientKey, string> = { protein_g: 'Protein', calcium_mg: 'Calcium', vitd_ug: 'Vitamin D', iron_mg: 'Iron', zinc_mg: 'Zinc' };
export const RATING_LABEL: Record<Exclude<Rating, 'not_enough_data'>, string> = { on_track: 'On track', could_use_more: 'Could use more' };

export const ADDITION_LABEL: Record<AdditionOption, string> = { butter: 'Butter', oil: 'Oil', sauce: 'Sauce', cheese: 'Cheese' };
export const DRINK_LABEL: Record<DrinkOption, string> = { water: 'Water', milk: 'Milk', juice: 'Juice' };
export const FORGOTTEN_LABEL: Record<ForgottenFood, string> = { snacks: 'Snacks', fruit: 'Fruit', vegetables: 'Vegetables', cheese: 'Cheese', milk: 'Milk', juice: 'Juice', water: 'Water', sweets: 'Sweets' };

export const HAND_LABEL: Record<HandCueKey, string> = { palm: 'Your palm', fist: 'Your fist', cupped_hand: 'A cupped hand', thumb: 'Your thumb', thumb_tip: 'Your thumb tip' };

export const COPY = {
  tabTitle: 'Food',
  locked: 'Food logging comes with the free trial.',
  unlock: 'Unlock',
  paused: 'Food logging is paused.',
  resume: 'Turn food logging on',
  pause: 'Pause food logging',
  support: 'If food or eating is stressful, talk to someone you trust or a doctor.',
  today: 'Today',
  nothingYet: 'Nothing logged yet.',
  holdToRemove: 'Press and hold an item to remove it.',
  groupsTitle: 'Food groups today',
  weekTitle: 'This week',
  weekNeedsDays: 'Log on 7 days to see the weekly guide.',
  weekDisclaimer: 'Food logs usually miss 10–25%. This is a weekly guide, not a measurement.',
  vitaminDSun: 'Vitamin D also comes from sunlight.',
  eveningCheck: 'Evening check',
  logTitle: 'Log food',
  again: 'Again?',
  searchPlaceholder: 'Search foods',
  noMatches: 'No match. Try another word.',
  barcode: 'Barcode',
  label: 'Label',
  voice: 'Voice',
  done: 'Done',
  save: 'Save',
  cancel: 'Cancel',
  amount: 'How much?',
  gramsOptional: 'Or grams',
  askAdditions: 'Anything added?',
  askDrink: 'A drink with it?',
  added: 'Added',
  barcodeTitle: 'Scan a barcode',
  barcodeHint: 'Point the camera at the barcode.',
  cameraNeeded: 'The camera is needed to scan.',
  allowCamera: 'Allow camera',
  looking: 'Looking it up…',
  notFound: 'This product is not in Open Food Facts.',
  offline: 'No connection. Try again when you are online.',
  lookupFailed: 'The lookup did not work. Try again later.',
  scanAgain: 'Scan again',
  useLabel: 'Scan the label',
  useSearch: 'Search instead',
  incomplete: 'Some nutrients are missing for this product.',
  attribution: 'Data: Open Food Facts (ODbL)',
  labelTitle: 'Scan a label',
  labelHint: 'Fit the Nutrition Facts panel in the frame.',
  takePhoto: 'Take photo',
  reading: 'Reading the label…',
  labelCheck: 'Check the numbers against the label.',
  labelNothing: 'The label could not be read. Type the numbers.',
  labelFromPercent: 'Some amounts come from the % Daily Value.',
  typeInstead: 'Type the numbers',
  retake: 'Retake',
  foodName: 'Name of the food',
  perServing: 'Per serving',
  servings: 'Servings eaten',
  voiceTitle: 'Say what you ate',
  voiceHint: 'For example: two eggs and toast.',
  voicePlaceholder: 'two eggs and toast',
  speak: 'Speak',
  stop: 'Stop',
  listening: 'Listening…',
  voiceTypeOnly: 'Voice is not available here. Type it.',
  findFoods: 'Find foods',
  voiceNoFoods: 'No foods found in that. Try other words.',
  noMatchFor: 'No match',
  change: 'Change',
  remove: 'Remove',
  saveAll: 'Save all',
  reviewTitle: 'Evening check',
  reviewForgot: 'Easy to forget. Anything to add?',
  reviewNoGaps: 'No long gaps today.',
  usualQuestion: 'Was today a usual day?',
  usualYes: 'Yes, a usual day',
  usualNo: 'No, not usual',
  add: 'Add',
} as const;

export function gapQuestion(gap: Gap): string {
  if (gap.kind === 'nothing_logged') return 'Nothing is logged today yet.';
  return `Anything between ${clockLabel(gap.fromMinute)} and ${clockLabel(gap.toMinute)}?`;
}

export function daysLoggedLine(used: number, needed: number): string {
  return `${Math.min(used, needed)} of ${needed} days logged`;
}

/** "1.5 of 3 cups". Amounts only. */
export function groupLine(amount: number, target: number | null, unit: string): string {
  const n = (v: number) => String(Math.round(v * 10) / 10);
  return target === null ? `${n(amount)} ${unit}` : `${n(amount)} of ${n(target)} ${unit}`;
}

/** A database description without its "not specified" clauses, short enough for a chip: "Milk, NFS" -> "Milk". */
export function shortName(description: string, max = 30): string {
  const plain = description.replace(/,?\s*\bNFS\b/g, '').replace(/,?\s*\bNS as to [^,]*/g, '').replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '');
  const name = plain === '' ? description.trim() : plain;
  return name.length <= max ? name : `${name.slice(0, max - 1).trimEnd()}…`;
}

export function handCueLine(label: string, note: string): string {
  return `${label}: ${note}.`;
}
