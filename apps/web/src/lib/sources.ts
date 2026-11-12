/** Every citation the site uses. Pages pick from this list by key; nothing is cited that is not here. */
export interface Source { text: string; url?: string }

export const SOURCES = {
  cdc: {
    text: 'Centers for Disease Control and Prevention, National Center for Health Statistics. CDC Growth Charts (2000): stature-for-age, ages 2 to 20 years.',
    url: 'https://www.cdc.gov/growthcharts/',
  },
  tanner: {
    text: 'Tanner JM, Goldstein H, Whitehouse RH. Standards for children’s height at ages 2–9 years allowing for heights of parents. Arch Dis Child 1970;45:755–762.',
  },
  khamisRoche: {
    text: 'Khamis HJ, Roche AF. Predicting adult stature without using skeletal age: the Khamis-Roche method. Pediatrics 1994;94:504–507. Erratum: Pediatrics 1995;95:457.',
  },
  coleWright: {
    text: 'Cole TJ, Wright CM. A chart to predict adult height from a child’s current height. Ann Hum Biol 2011;38:662–668.',
  },
  gaete: {
    text: 'Gaete X, et al. Horm Res Paediatr 2025. Study of height gained after the first period, by age at first period.',
  },
  hulanicka: {
    text: 'Hulanicka B, Kotlarz K. The final phase of growth in height. Ann Hum Biol 1983;10:429–434.',
  },
  barstow: {
    text: 'Barstow C, Rerucha C. Evaluation of short and tall stature in children. Am Fam Physician 2015;92:43–50.',
    url: 'https://www.aafp.org/pubs/afp/issues/2015/0701/p43.html',
  },
  pes: {
    text: 'Pediatric Endocrine Society. Patient resources on precocious (early) puberty and delayed puberty.',
    url: 'https://pedsendo.org/',
  },
  aasm: {
    text: 'Paruthi S, et al. Recommended amount of sleep for pediatric populations: a consensus statement of the American Academy of Sleep Medicine. J Clin Sleep Med 2016;12:785–786.',
  },
  who: {
    text: 'World Health Organization. WHO guidelines on physical activity and sedentary behaviour. Geneva: WHO; 2020.',
    url: 'https://www.who.int/publications/i/item/9789240015128',
  },
} as const satisfies Record<string, Source>;

export type SourceKey = keyof typeof SOURCES;
