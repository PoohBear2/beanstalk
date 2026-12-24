/**
 * The coach: plain answers to the questions people ask most, written once and kept on the phone.
 * No chat server, nothing typed leaves the device. Every answer keeps to what the evidence supports.
 */
export type Topic = 'height' | 'sleep' | 'food' | 'exercise' | 'puberty' | 'measuring';
export interface Answer { id: string; topic: Topic; q: string; a: string[]; link?: { label: string; href: string } }

export const TOPICS: { value: Topic; label: string }[] = [
  { value: 'height', label: 'Height' }, { value: 'sleep', label: 'Sleep' }, { value: 'food', label: 'Food' },
  { value: 'exercise', label: 'Exercise' }, { value: 'puberty', label: 'Puberty' }, { value: 'measuring', label: 'Measuring' },
];

export const ANSWERS: readonly Answer[] = [
  { id: 'how-tall', topic: 'height', q: 'How tall will I be?', a: ['Nobody can give one exact number. Beanstalk gives a range that should hold 9 times in 10, and the most likely height inside it.', 'The range comes from height today, age, weight and both parents. It tightens as you get older and add measurements.'], link: { label: 'See the estimate', href: '/result' } },
  { id: 'genes', topic: 'height', q: 'How much is down to genes?', a: ['Most of it. In well-fed populations about 80% of the difference in height between people is inherited.', 'The rest is mostly health, food and sleep through childhood. Those help you reach the height your genes allow; they do not go past it.'] },
  { id: 'goal', topic: 'height', q: 'Can I reach my goal height?', a: ['Set a goal and Beanstalk reads the chance straight off your range, as "about N in 10".', 'A goal above the top of the range is very unlikely. That is worth knowing early, and it says nothing about your health.'], link: { label: 'Set a goal', href: '/goal' } },
  { id: 'stretch', topic: 'height', q: 'Do stretches or hanging add height?', a: ["No. Nothing you do with stretches or a bar lengthens bone, and anyone who says otherwise is selling something.", 'Good posture does let you stand at your full measured height, which slouching can hide by a centimetre or two.'], link: { label: 'Posture reset', href: '/routine/posture' } },
  { id: 'supplements', topic: 'height', q: 'Do height pills work?', a: ['No. There is no pill, powder or vitamin shown to add height in a healthy person.', 'If a doctor finds a real shortage, such as low vitamin D, treating it helps health. That is a medical call, not a shopping one.'] },
  { id: 'when-stop', topic: 'height', q: 'When do people stop growing?', a: ['Girls usually finish around 14 to 16, boys around 16 to 18. Some carry on a little later.', 'Growth ends when the growth plates in the long bones close. After that, height is set.'] },
  { id: 'short-worry', topic: 'height', q: 'When is it worth seeing a doctor?', a: ['If height drops across the lines on the chart, growth is under about 4 cm a year before puberty, or puberty is very early or very late.', 'Beanstalk flags these on the Growth tab and can make a PDF to take along. They are screening signs, not a diagnosis.'], link: { label: 'Open Growth', href: '/(tabs)/growth' } },

  { id: 'sleep-need', topic: 'sleep', q: 'How much sleep do I need?', a: ['Ages 6 to 12: 9 to 12 hours. Ages 13 to 18: 8 to 10 hours. Adults: 7 or more.', 'Your own goal is on the Today tab, set from your age.'], link: { label: 'My sleep week', href: '/sleep' } },
  { id: 'sleep-growth', topic: 'sleep', q: 'Does sleep affect growth?', a: ['Growth hormone is released mostly in deep sleep, so regular, long-enough sleep matters for normal growth.', 'Extra sleep beyond your range does not add height. Enough is the goal.'] },
  { id: 'sleep-better', topic: 'sleep', q: 'How do I fall asleep faster?', a: ['Keep the same bedtime and wake time, weekends too.', 'Put screens away 30 to 60 minutes before bed, and keep the room cool, dark and quiet.', 'No caffeine after lunch.'] },

  { id: 'food-growth', topic: 'food', q: 'What should I eat while growing?', a: ['Enough food overall, with protein, calcium, vitamin D, iron and zinc covered. Dairy or fortified alternatives, eggs, beans, fish, meat, greens and whole grains do most of the work.', 'Beanstalk shows which of these your week is covering, without counting calories.'], link: { label: 'Open Food', href: '/(tabs)/food' } },
  { id: 'protein', topic: 'food', q: 'How much protein do I need?', a: ['Roughly 0.85 to 0.95 g per kg of body weight a day for ages 9 to 18. Most people who eat regular meals get there.', 'More than you need is not turned into height.'] },
  { id: 'milk', topic: 'food', q: 'Does milk help?', a: ['Milk is an easy source of calcium, protein and often vitamin D, all of which growing bones use.', 'It is not magic. Other foods cover the same nutrients if you do not drink it.'] },
  { id: 'coffee', topic: 'food', q: 'Does coffee stunt growth?', a: ['No, that is a myth. Caffeine late in the day can cut into sleep, though, and sleep does matter.'] },

  { id: 'exercise-best', topic: 'exercise', q: 'Which exercise is best?', a: ['About 60 minutes a day of anything that gets you breathing hard, with jumping or running on at least three days. Impact builds stronger bones while you are growing.', 'Pick sports you enjoy. That is what keeps you at it.'], link: { label: 'Bone-building jumps', href: '/routine/jumps' } },
  { id: 'weights', topic: 'exercise', q: 'Do weights stunt growth?', a: ['No. Strength training is safe for young people with good form, sensible loads and supervision.', 'Injuries come from poor technique and showing off, not from lifting itself.'], link: { label: 'Strength basics', href: '/routine/strength' } },
  { id: 'posture', topic: 'exercise', q: 'How do I fix my posture?', a: ['Short daily work beats long occasional work: chin tucks, wall angels, upper-back extension and cat-cow.', 'Raise your screen to eye level and get up every half hour.'], link: { label: 'Posture reset', href: '/routine/posture' } },

  { id: 'puberty-growth', topic: 'puberty', q: 'How does puberty change growth?', a: ['There is a growth spurt: around 8 cm a year for girls and 9 to 10 cm for boys at its peak, then growth slows and stops.', 'When puberty starts shifts when you grow, much more than where you end up.'] },
  { id: 'late-bloomer', topic: 'puberty', q: 'What if I started late?', a: ['Late starters are often shorter than classmates for a while and then catch up, because they keep growing after others stop.', 'No signs of puberty by 13 for girls or 14 for boys is worth a visit to the doctor.'] },
  { id: 'period', topic: 'puberty', q: 'How much do girls grow after a first period?', a: ['Usually about 5 to 8 cm more, over the next two years or so.', 'That is why Beanstalk asks about it: it tightens the top of the range.'] },

  { id: 'measure-how', topic: 'measuring', q: 'How do I measure properly?', a: ['Shoes off, heels, back and head against a wall, looking straight ahead. Flat book on the head, mark the wall, measure floor to mark.', 'Measure at the same time of day each time.'], link: { label: 'Add a measurement', href: '/measure' } },
  { id: 'morning', topic: 'measuring', q: 'Why am I shorter at night?', a: ['The discs in your spine compress through the day. Evenings run about 1 to 2 cm shorter than mornings.', 'It is normal and it resets overnight.'] },
  { id: 'how-often', topic: 'measuring', q: 'How often should I measure?', a: ['Once a month is plenty. Growth is too slow to see week to week, and small errors look like changes.', 'Beanstalk reminds you on measure day.'] },
];

/** Answers matching a typed question: every word must appear in the question or its answer. */
export function searchAnswers(query: string, topic?: Topic): Answer[] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  return ANSWERS.filter((x) => (!topic || x.topic === topic) && words.every((w) => `${x.q} ${x.a.join(' ')}`.toLowerCase().includes(w)));
}
/** The four shown first. */
export const STARTERS = ['how-tall', 'stretch', 'sleep-need', 'food-growth'] as const;
