/**
 * Every number the food database build uses, with where it comes from.
 * `PUBLISHED` values are taken from the cited source. `ASSUMED` values are design choices with
 * no published figure behind them yet; each says what would replace it.
 */
export const PUBLISHED = {
  /**
   * USDA FoodData Central, Survey Foods (FNDDS 2021-2023), released 2024-10-31. Public domain (CC0 1.0).
   * Listed on https://fdc.nal.usda.gov/download-datasets
   */
  source: {
    name: 'USDA FoodData Central - Survey Foods (FNDDS 2021-2023)',
    url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip',
    file: 'FoodData_Central_survey_food_json_2024-10-31.zip',
    version: 'FNDDS 2021-2023',
    releaseDate: '2024-10-31',
    license: 'CC0 1.0',
  },
  /** FoodData Central nutrient ids (and legacy nutrient numbers) as they appear in the download. Amounts are per 100 g. */
  nutrientIds: {
    protein_g: { id: 1003, number: '203' },
    calcium_mg: { id: 1087, number: '301' },
    vitd_ug: { id: 1114, number: '328' }, // Vitamin D (D2 + D3), µg
    iron_mg: { id: 1089, number: '303' },
    zinc_mg: { id: 1095, number: '309' },
    energy_kcal: { id: 1008, number: '208' },
    fat_g: { id: 1004, number: '204' },
    carb_g: { id: 1005, number: '205' },
    fiber_g: { id: 1079, number: '291' },
  },
  /** foodAttributeType.id of the "Additional Description" attributes (other names for the food). */
  additionalDescriptionTypeId: 1001,
  /**
   * What counts as 1 cup-equivalent or 1 ounce-equivalent, Dietary Guidelines for Americans
   * 2020-2025, Table A3-2 footnote c:
   * https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf
   *  Vegetables, fruits (1 cup eq): 1 cup raw or cooked; 1 cup juice; 2 cups leafy salad greens; 1/2 cup dried.
   *  Grains (1 oz eq): 1/2 cup cooked rice, pasta or cereal; 1 oz slice of bread; 1 oz ready-to-eat cereal.
   *  Dairy (1 cup eq): 1 cup milk, yogurt or fortified soymilk; 1 1/2 oz natural cheese.
   *  Protein foods (1 oz eq): 1 oz meat, poultry or seafood; 1 egg; 1/4 cup cooked beans or tofu; 1/2 oz nuts or seeds.
   */
  gramsPerOunce: 28.35,
  naturalCheeseOzPerCupEq: 1.5,
  nutsOzPerOzEq: 0.5,
} as const;

/**
 * Gram weights that turn the equivalents above into "per 100 g". The download has no FPED (Food
 * Patterns Equivalents Database) file, so each food's group comes from its WWEIA category and one
 * typical weight per category. Approximate by construction; mixed dishes get no group.
 * Replace all of it with the FPED 2021-2023 per-food equivalents (USDA ARS).
 */
export const ASSUMED = {
  gramsPerCup: {
    milk: 245,
    yogurt: 245,
    /** Cottage and ricotta cheese are counted like yogurt by volume here; MyPlate counts 2 cups cottage cheese as 1 cup-eq (not read in this session). */
    cottageCheesePerCupEq: 450,
    fruit: 150,
    driedFruitHalfCup: 75,
    juice: 248,
    vegetables: 130,
    leafyTwoCups: 95,
    potatoes: 150,
    cookedGrainHalfCup: 80,
    cookedCerealHalfCup: 117,
    cookedBeansQuarterCup: 43,
    tofuQuarterCup: 62,
  },
  /** One large egg without shell, g. */
  gramsPerEgg: 50,
} as const;
