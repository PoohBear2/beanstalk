import type { NutrientKey } from '@beanstalk/nutrition';

/**
 * Common foods whose usual portion gives at least a tenth of a teenager's daily target for the
 * nutrient. `food` is the description in the bundled food database (FNDDS 2021-2023); ideas.test.ts
 * checks each one against that file, so the table cannot drift from the data.
 */
export interface FoodIdea { label: string; food: string }

export const NUTRIENT_IDEAS: Readonly<Record<NutrientKey, readonly FoodIdea[]>> = {
  protein_g: [
    { label: 'eggs', food: 'Egg, whole, cooked, NS as to cooking method' },
    { label: 'chicken', food: 'Chicken breast, NS as to cooking method, skin not eaten' },
    { label: 'beans', food: 'Beans, NFS' },
    { label: 'yogurt', food: 'Yogurt, NFS' },
    { label: 'peanut butter', food: 'Peanut butter' },
  ],
  calcium_mg: [
    { label: 'milk', food: 'Milk, NFS' },
    { label: 'yogurt', food: 'Yogurt, NFS' },
    { label: 'cheese', food: 'Cheese, NFS' },
    { label: 'soy milk', food: 'Soy milk, unsweetened' },
  ],
  vitd_ug: [
    { label: 'milk', food: 'Milk, NFS' },
    { label: 'salmon', food: 'Fish, salmon, NFS' },
    { label: 'breakfast cereal', food: "Cereal, O's, NFS" },
    { label: 'soy milk', food: 'Soy milk, unsweetened' },
  ],
  iron_mg: [
    { label: 'beans', food: 'Beans, NFS' },
    { label: 'lentils', food: 'Lentils, NFS' },
    { label: 'breakfast cereal', food: "Cereal, O's, NFS" },
    { label: 'beef', food: 'Beef, ground' },
  ],
  zinc_mg: [
    { label: 'beef', food: 'Beef, ground' },
    { label: 'yogurt', food: 'Yogurt, NFS' },
    { label: 'lentils', food: 'Lentils, NFS' },
    { label: 'chicken', food: 'Chicken breast, NS as to cooking method, skin not eaten' },
  ],
};

/** Share of the daily target a usual portion must give to be in the table. */
export const IDEA_MIN_SHARE = 0.1;

/** One idea for a nutrient. `turn` (the week or day number) moves through the list so the idea changes over time. */
export function ideaFor(key: NutrientKey, turn = 0): string {
  const list = NUTRIENT_IDEAS[key];
  const i = ((Math.trunc(turn) % list.length) + list.length) % list.length;
  return list[i]!.label;
}
