import type { Method, Note, RedFlag } from '@beanstalk/engine';

export const METHOD_NAME: Record<Method, string> = {
  'khamis-roche': 'Khamis-Roche method',
  'percentile-projection': 'CDC growth-chart projection',
  'mid-parental': "Parents' heights (Tanner)",
  adult: 'Adult height',
};

export const NOTE_TEXT: Record<Note, string> = {
  parents_reported: "Parents' heights were from memory, so the range is a little wider.",
  parents_missing: "Add both parents' heights and weight for a tighter range.",
  in_puberty_wider: 'Puberty timing makes the estimate less certain for now.',
  menarche_cap: 'Growth after a first period is limited, so the top of the range is lower.',
  at_adult_height: 'Growth is essentially complete.',
  outside_validated_ages: 'This age is outside the ages the method was built on.',
};

export const FLAG_TEXT: Record<RedFlag, string> = {
  short_for_age: 'Height is below the 3rd percentile for age.',
  slow_growth: 'Growth over the last months is under 5 cm a year.',
  far_below_family: "Height is tracking well below what the parents' heights suggest.",
  late_puberty: 'No signs of puberty yet at this age.',
  early_puberty: 'Signs of puberty earlier than usual.',
};
