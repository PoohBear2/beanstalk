/**
 * Every number the habits package uses, with where it comes from.
 * `published` values are taken from the cited source. `assumed` values are design choices with
 * no published figure behind them; each says what would replace it. Nothing else in the package
 * may contain a bare tuning number.
 */
export const PUBLISHED = {
  /**
   * Hours of sleep per 24 h.
   * Children and teens: Paruthi et al., "Recommended amount of sleep for pediatric populations: a consensus
   * statement of the American Academy of Sleep Medicine", J Clin Sleep Med 2016;12(6):785-786
   * (1-2 y 11-14 h and 3-5 y 10-13 h including naps; 6-12 y 9-12 h; 13-18 y 8-10 h).
   * Adults: Watson et al., AASM / Sleep Research Society consensus, Sleep 2015;38(6):843-844 (7 or more hours).
   */
  sleepHours: {
    toddler: { minAge: 1, minHours: 11, maxHours: 14 },
    preschool: { minAge: 3, minHours: 10, maxHours: 13 },
    child: { minAge: 6, minHours: 9, maxHours: 12 },
    teen: { minAge: 13, minHours: 8, maxHours: 10 },
    adult: { minAge: 19, minHours: 7 },
  },
  /**
   * WHO guidelines on physical activity and sedentary behaviour, 2020 (Bull et al., Br J Sports Med 2020;54:1451-1462).
   * Ages 5-17: an average of 60 min a day of moderate-to-vigorous activity across the week, with vigorous
   * activity and muscle- and bone-strengthening on at least 3 days a week.
   * Ages 18-64: 150-300 min of moderate activity a week (or 75-150 vigorous), muscle strengthening on 2 or more days.
   */
  activity: {
    youth: { minAge: 5, mvpaMinutesPerDay: 60, strengtheningDaysPerWeek: 3 },
    adult: { minAge: 18, moderateMinutesPerWeek: { min: 150, max: 300 }, strengtheningDaysPerWeek: 2 },
  },
  /** Height lost between morning and evening, mm (PMC1478354; the figure is taken from the brief, the paper itself not yet read). */
  diurnalLossMm: { low: 14, high: 18 },
  /** iOS keeps only the soonest 64 pending local notifications per app; a repeating one counts once (Apple, UNUserNotificationCenter / UILocalNotification documentation). */
  iosPendingNotificationLimit: 64,
} as const;

/**
 * Sources behind the routines' evidence notes (no number is taken from them):
 * - strength_safe_supervised: Stricker, Faigenbaum, McCambridge, "Resistance Training for Children and
 *   Adolescents", AAP clinical report, Pediatrics 2020;145(6):e20201011.
 * - jumps_build_bone: WHO 2020 (bone-strengthening activity on 3+ days a week for ages 5-17); jumping trials
 *   such as Fuchs et al., J Bone Miner Res 2001;16(1):148-156.
 * - posture_full_measured_height: no growth claim is made; posture changes how much of one's height is measured.
 */

export const ASSUMED = {
  /** Missed days a streak forgives per ISO week. A product choice; nothing published. */
  streakFreezesPerWeek: 1,
  /** Days in the sleep average ending today. */
  sleepAverageDays: 7,
  /** Calendar months between measure days. Replace if a published interval for home height tracking is adopted (clinics use 3-6 months for growth rate). */
  measureIntervalMonths: 1,
  /** Same-day height entries further apart than this are flagged, cm. Replace with a published technical error of measurement for home stadiometry. */
  sameDayToleranceCm: 0.5,
  /** Measurements before this hour count as morning, from it on as evening. Replace with hours-since-waking once the app asks for it (most of the loss comes in the first hours up). */
  morningEndsHour: 12,
  /** Minutes before bedtime the wind-down reminder fires when the user gives no lead. */
  windDownLeadMinutes: 30,
  /** A monthly repeating trigger is used up to this day of the month; later days do not exist in every month and are planned as dated one-offs. (28 is the length of the shortest month, not a tuning value.) */
  lastDayInEveryMonth: 28,
  /**
   * Routine doses and lengths. Starting amounts chosen to be short and easy, not prescriptions from a trial.
   * Replace with doses from a reviewed programme (e.g. the jump counts of a bone-loading trial) when one is adopted.
   */
  routines: {
    posture: { totalMinutes: 5, chinTuckReps: 10, wallAngelReps: 10, thoracicExtensionSeconds: 45, catCowReps: 10, deadHangSeconds: 20 },
    jumps: { totalMinutes: 4, jumpingJackSeconds: 45, squatJumpReps: 10, skippingSeconds: 60 },
    strength: { totalMinutes: 6, squatReps: 12, pushUpReps: 8, plankSeconds: 30, gluteBridgeReps: 12 },
  },
} as const;
