import type { AdditionOption, ForgottenFood } from '@beanstalk/nutrition';

/** The food logged, at its usual amount, by each "Anything added?" chip. Descriptions are from the bundled database; quickAdds.test.ts checks they exist. */
export const ADDITION_FOODS: Readonly<Record<AdditionOption, string>> = {
  butter: 'Butter, NFS',
  oil: 'Vegetable oil, NFS',
  sauce: 'Sauce, NFS',
  cheese: 'Cheese, NFS',
};

export type DrinkOption = 'water' | 'milk' | 'juice';
export const DRINK_OPTIONS: readonly DrinkOption[] = ['water', 'milk', 'juice'];
/** The drink logged, at its usual amount, by each "A drink with it?" chip. */
export const DRINK_FOODS: Readonly<Record<DrinkOption, string>> = {
  water: 'Water, tap',
  milk: 'Milk, NFS',
  juice: 'Orange juice, 100%, NFS',
};

/** What the search is filled with when a forgotten-food chip is tapped in the evening check. Empty: just open the log. */
export const FORGOTTEN_SEARCH: Readonly<Record<ForgottenFood, string>> = {
  snacks: '',
  fruit: 'fruit',
  vegetables: 'vegetables',
  cheese: 'cheese',
  milk: 'milk',
  juice: 'juice',
  water: 'water',
  sweets: '',
};
