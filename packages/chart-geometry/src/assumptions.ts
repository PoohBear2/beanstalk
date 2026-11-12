/**
 * Every number the chart geometry uses, with where it comes from.
 * `published` values are taken from the cited source. `assumed` values are layout choices with no
 * published figure behind them; each says what would replace it. Nothing else in the package may
 * contain a bare tuning number.
 */
export const PUBLISHED = {
  /**
   * z-scores of the percentile lines drawn on the CDC 2000 stature-for-age charts (3rd to 97th):
   * the standard normal quantiles, to six decimals (CDC's data files print them as -1.881, -1.282, -0.674, 0, ...).
   */
  percentileZ: { 3: -1.880794, 10: -1.281552, 25: -0.67449, 50: 0, 75: 0.67449, 90: 1.281552, 97: 1.880794 },
  /** The CDC 2000 curves end at age 20, which is where the adult-height marker sits (engine LMS_MAX_AGE_YEARS is the same number). */
  adultAgeYears: 20,
  /** Inches in a foot. */
  inchesPerFoot: 12,
} as const;

export const ASSUMED = {
  /** Age step between samples of a percentile curve, years. Given by the design brief; CDC tabulates monthly, so anything up to 1/12 could replace it. */
  sampleStepYears: 0.25,
  /** About how many ticks an axis aims for. Layout choice. */
  xTickTarget: 9,
  yTickTarget: 6,
  /** Tick steps allowed on a feet-and-inches axis, inches. */
  inchTickSteps: [1, 2, 3, 6, 12, 24],
  /** Gap between the right edge of the plot and a curve's label, px. */
  curveLabelGapPx: 4,
  /**
   * Share card layout on a 1080 x 1920 reference, px: [top, height, font size] of each text slot and the
   * safe margins. Design values; replace with the designer's spec when there is one.
   */
  shareCard: {
    width: 1080,
    height: 1920,
    marginX: 96,
    marginY: 144,
    title: { top: 200, height: 80, fontSize: 56 },
    range: { top: 620, height: 200, fontSize: 144 },
    percentile: { top: 880, height: 72, fontSize: 48 },
    method: { top: 976, height: 56, fontSize: 36 },
    footer: { top: 1680, height: 64, fontSize: 40 },
  },
} as const;
