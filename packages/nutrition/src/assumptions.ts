/**
 * Every number the nutrition package uses, with where it comes from.
 * `PUBLISHED` values are taken from the cited source. `ASSUMED` values are design choices with
 * no published figure behind them yet; each says what would replace it. Nothing else in the
 * package may contain a bare tuning number.
 *
 * Sources read on 2026-11-12:
 *  [DGA]  Dietary Guidelines for Americans, 2020-2025 (USDA/HHS), Appendix 1 Table A1-2 "Daily
 *         Nutritional Goals, Ages 2 and Older" and Appendix 3 Table A3-2 "Healthy U.S.-Style
 *         Dietary Pattern". The RDAs in A1-2 are the National Academies DRIs (it cites IOM 2006
 *         and IOM 2011).
 *         https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf
 *  [DRI11] National Academies, Dietary Reference Intakes for Calcium and Vitamin D (2011),
 *         summary tables (all five nutrients, by life stage).
 *         https://www.nationalacademies.org/read/13050/chapter/24
 *  [DRI05] National Academies, Dietary Reference Intakes for Energy ... Protein and Amino Acids
 *         (2005), protein RDA in g/kg/day. Chapter text could not be read (page images); the
 *         g/kg figures were confirmed only through a search-result extract of the National
 *         Academies summary table. https://www.nationalacademies.org/read/10490/chapter/12
 * The NIH Office of Dietary Supplements fact sheets (ods.od.nih.gov) and myplate.gov refused or
 * did not resolve for automated requests, so [DGA] and [DRI11] were used in their place.
 */
export const PUBLISHED = {
  /** Protein RDA, g per kg body weight per day [DRI05]. */
  proteinGPerKg: { '4-8': 0.95, '9-13': 0.95, '14-18': 0.85, '19-30': 0.8, '31-50': 0.8 },
  /** Protein RDA, g/day for the reference body weight [DGA A1-2, DRI11]. */
  proteinGPerDay: {
    female: { '4-8': 19, '9-13': 34, '14-18': 46, '19-30': 46, '31-50': 46 },
    male: { '4-8': 19, '9-13': 34, '14-18': 52, '19-30': 56, '31-50': 56 },
  },
  /** Calcium RDA, mg/day [DGA A1-2, DRI11]. */
  calciumMg: {
    female: { '4-8': 1000, '9-13': 1300, '14-18': 1300, '19-30': 1000, '31-50': 1000 },
    male: { '4-8': 1000, '9-13': 1300, '14-18': 1300, '19-30': 1000, '31-50': 1000 },
  },
  /** Vitamin D RDA, IU/day, the same for every band here [DGA A1-2]; 15 µg in [DRI11]. */
  vitaminDIu: 600,
  /** 1 µg cholecalciferol = 40 IU [DRI11 summary table footnote]. */
  vitaminDIuPerUg: 40,
  /** Iron RDA, mg/day [DGA A1-2, DRI11]. */
  ironMg: {
    female: { '4-8': 10, '9-13': 8, '14-18': 15, '19-30': 18, '31-50': 18 },
    male: { '4-8': 10, '9-13': 8, '14-18': 11, '19-30': 8, '31-50': 8 },
  },
  /** Zinc RDA, mg/day [DGA A1-2, DRI11]. */
  zincMg: {
    female: { '4-8': 5, '9-13': 8, '14-18': 9, '19-30': 8, '31-50': 8 },
    male: { '4-8': 5, '9-13': 8, '14-18': 11, '19-30': 11, '31-50': 11 },
  },
  /**
   * Healthy U.S.-Style Dietary Pattern, daily amounts by pattern level [DGA A3-2]. The key is the
   * pattern's energy level; it only picks a row and is never shown.
   * Fruit, vegetables, dairy in cup-equivalents; grains and protein foods in ounce-equivalents.
   */
  pattern: {
    1200: { vegetables: 1.5, fruit: 1, grains: 4, dairy: 2.5, protein: 3 },
    1400: { vegetables: 1.5, fruit: 1.5, grains: 5, dairy: 2.5, protein: 4 },
    1600: { vegetables: 2, fruit: 1.5, grains: 5, dairy: 3, protein: 5 },
    1800: { vegetables: 2.5, fruit: 1.5, grains: 6, dairy: 3, protein: 5 },
    2000: { vegetables: 2.5, fruit: 2, grains: 6, dairy: 3, protein: 5.5 },
    2200: { vegetables: 3, fruit: 2, grains: 7, dairy: 3, protein: 6 },
    2400: { vegetables: 3, fruit: 2, grains: 8, dairy: 3, protein: 6.5 },
  },
  /** The pattern level the Guidelines assess for each age-sex group [DGA A1-2, "Calorie Level Assessed"]. */
  patternLevel: {
    female: { '4-8': 1200, '9-13': 1600, '14-18': 1800, '19-30': 2000, '31-50': 1800 },
    male: { '4-8': 1400, '9-13': 1800, '14-18': 2200, '19-30': 2400, '31-50': 2200 },
  },
  /** Dairy is 3 cup-eq/day for ages 9-18 whatever the pattern level [DGA A3-2 footnote a]. */
  dairyCupsAges9to18: 3,
  /**
   * Days of records needed to estimate one person's usual intake of a nutrient: 8-15 for most
   * (the caller's research summary; not read in this session). The minimum below is under that
   * range on purpose, which is why the result is a weekly guide and carries the disclaimer key.
   */
  usualIntakeDaysNeeded: [8, 15],
} as const;

export const ASSUMED = {
  /** Logged days averaged for a rating. Replace with 8-15 once people are shown to log that long. */
  minLoggedDays: 7,
  /** The 7 most recent usable days must fall inside this many calendar days ending today. */
  windowDays: 14,
  /**
   * 'on_track' when mean intake is at least this share of the RDA. The RDA is set above what
   * most people need (about 1.2x the average requirement when the requirement's CV is 10%), so
   * 0.8 sits near the average requirement. Replace with each nutrient's EAR (cut-point method).
   */
  onTrackShareOfTarget: 0.8,
  /** Days marked not usual are left out of the mean and do not count toward the 7. */
  unusualDaysCount: false,
  /**
   * Hand-size cues for an adult-sized hand. Common teaching aids; no source was read for the
   * figures. Replace with a cited portion-size aid, and with smaller values for small hands.
   */
  handCues: {
    palm: { grams: 85, note: 'cooked meat, fish or poultry, about 3 oz' },
    fist: { millilitres: 240, note: 'about 1 cup' },
    cupped_hand: { millilitres: 120, note: 'about half a cup' },
    thumb: { millilitres: 15, note: 'about 1 tablespoon' },
    thumb_tip: { millilitres: 5, note: 'about 1 teaspoon' },
  },
  /** "A few" when spoken ("a few crackers"). */
  aFew: 3,
  /** A gap this long between eating occasions, while awake, is asked about in the evening review (the product brief's figure). */
  gapMinutes: 180,
  /**
   * Forgotten-food probes for the evening review, adapted from the forgotten-foods step of the
   * USDA Automated Multiple-Pass Method / ASA24 (Moshfegh et al. 2008, Am J Clin Nutr 88:324;
   * not read in this session). Replace with the method's exact list once read.
   */
  forgottenFoods: ['snacks', 'fruit', 'vegetables', 'cheese', 'milk', 'juice', 'water', 'sweets'],
  /** Asked in "Anything added?". */
  additionOptions: ['butter', 'oil', 'sauce', 'cheese'],
  /**
   * WWEIA food category numbers (as in FNDDS 2021-2023) used by the meal prompts. Which
   * categories count is a design choice. Replace with the AMPM food-specific addition probes.
   */
  wweia: {
    /** Foods that often carry an unlogged fat, sauce or cheese: rice, pasta, breads, pancakes, cooked cereals, vegetables, potatoes, eggs. */
    takesAdditions: [
      [2502, 2502], [4002, 4004], [4202, 4208], [4402, 4404], [4802, 4804], [6402, 6420], [6802, 6806],
    ],
    /** Fats, cheese, spreads, dressings, condiments and sauces: logging any of these means the question was already answered. */
    additions: [[1602, 1604], [8002, 8012], [8402, 8412], [8806, 8806]],
    /** Milks, plant milks, juices, soft drinks, coffee, tea, alcohol, water. */
    drinks: [[1002, 1402], [1902, 1902], [7002, 7804]],
  },
} as const;
