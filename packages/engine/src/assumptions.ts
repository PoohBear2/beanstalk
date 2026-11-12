/**
 * Every number the engine uses, with where it comes from.
 * `published` values are taken from the cited source (some via secondary reports, marked).
 * `assumed` values are design choices with no published figure behind them yet; each says
 * what would replace it. Nothing else in the engine may contain a bare tuning number.
 */
export const PUBLISHED = {
  /** Khamis-Roche 90% error bounds, cm (reported in secondary sources; by-age figure not yet read). */
  krHalfWidth90Cm: { male: 5.3, female: 4.3 },
  /** Cole & Wright 2011: SE of percentile-based adult height prediction is 4-5 cm from age 4 to puberty. Upper value used. */
  projectionSeCm: 5,
  /** Tanner mid-parental target: (father + mother +/- 13) / 2, band +/- 8.5 cm (3rd-97th centile). */
  midParentalSexOffsetCm: 13,
  midParentalBandCm: 8.5,
  /** Epstein 1995 correction of self-reported parent stature, inches (via Sweeney 2022). */
  epstein: { mother: { a: 2.803, b: 0.953 }, father: { a: 2.316, b: 0.955 } },
  /** Gaete 2025: cm grown after menarche (mean, SD) by age at menarche; and in the first year. */
  postMenarche: {
    early: { maxAge: 11, mean: 8.2, sd: 3.2 },
    typical: { mean: 6.6, sd: 2.5 },
    late: { minAge: 13, mean: 4.4, sd: 1.6 },
    firstYearMean: 3.8,
    yearsToPlateau: 4,
  },
  /** Hulanicka 1983: men gained 2.13 cm on average between 18 and 27. */
  maleGainAfter18Cm: 2.13,
} as const;

export const ASSUMED = {
  /** Range multiplier while in puberty (KR is biased in early/late maturers). Replace with the by-age errors in Khamis & Roche 1994. */
  pubertyWidening: 1.25,
  /** Range multiplier when a parent's height is reported, not measured. Replace with a propagated error from Epstein 1995. */
  reportedParentWidening: 1.1,
  /** Ages where puberty status is unknown but likely underway, so the range is widened anyway. */
  pubertyLikelyAges: { male: [12, 16], female: [10, 14] } as { male: [number, number]; female: [number, number] },
  /** After the first year, growth after menarche is spread evenly to the plateau. Replace with yearly increments if published. */
  postMenarcheLinearAfterYear1: true,
  /** Men's gain after 18 is treated as finished by this age and spread evenly before it. */
  maleGrowthDoneAge: 21,
  /** Top of the range for a finished adult: room for measurement and time-of-day differences, cm. */
  adultToleranceCm: 1,
  /** Percentile projection keeps the same z-score to age 20 (no regression to the mean). Replace with Cole & Wright 2011 correlations. */
  projectionZCorrelation: 1,
} as const;
