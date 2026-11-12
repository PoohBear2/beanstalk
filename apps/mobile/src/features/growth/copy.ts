import type { Method, Note, RedFlag } from '@beanstalk/engine';

export const METHOD_NAME: Record<Method, string> = {
  'khamis-roche': 'Khamis-Roche method',
  'percentile-projection': 'CDC growth-chart projection',
  'mid-parental': "Parents' heights (Tanner)",
  adult: 'Adult height',
};

export const NOTE_TEXT: Record<Note, string> = {
  parents_reported: "Parents' heights from memory widen the range.",
  parents_missing: "Add parents' heights and weight to tighten it.",
  in_puberty_wider: 'Puberty makes it less certain for now.',
  menarche_cap: 'After a first period, the top of the range comes down.',
  at_adult_height: 'Growth is essentially complete.',
  outside_validated_ages: 'Outside the ages the method covers.',
};

export const FLAG_TEXT: Record<RedFlag, string> = {
  short_for_age: 'Below the 3rd percentile for age.',
  slow_growth: 'Growing under 5 cm a year.',
  far_below_family: "Tracking well below the parents' heights.",
  late_puberty: 'No signs of puberty yet.',
  early_puberty: 'Puberty earlier than usual.',
};
