/** Words for the average-height pages. Each age band says something different, with that age's own numbers. */
import type { Sex } from '@beanstalk/engine';
import { AGE_MAX, band, fastestTeenYear, medianCm, percentileRows, yearlyGrowth } from './ages';
import { formatCm, formatFtIn, formatLength } from './units';
import type { Qa } from './seo';

const both = (cm: number): string => `${formatCm(cm)} (${formatFtIn(cm)})`;
const len = (cm: number): string => formatLength(cm, 'cm');

export function ageContext(sex: Sex, age: number): string[] {
  const kid = sex === 'male' ? 'boy' : 'girl';
  const kids = sex === 'male' ? 'boys' : 'girls';
  const g = yearlyGrowth(sex, age);
  const b = band(sex, age);
  const out: string[] = [];

  if (b === 'early-childhood') {
    out.push(`Children grow fast between 2 and 4, but a little slower each year. The median ${kid} on the CDC chart gains ${len(g.after as number)} in the year after turning ${age}.`);
    out.push(age === 2
      ? 'Age 2 is where the CDC chart switches from length lying down to height standing up. A first standing measurement can read a little shorter than the last lying one.'
      : 'By this age most children have settled near the percentile they follow through childhood. Moving across percentile lines was common before 3 and is less common now.');
    out.push('At this age a wriggling child is hard to measure. Measure twice, without shoes, against a wall.');
  } else if (b === 'pre-puberty') {
    out.push(`From about 5 until puberty, growth is steady. The median ${kid} gains ${len(g.after as number)} in the year after turning ${age}.`);
    out.push(`Most ${kids} this age grow at least 5 cm (2 in) a year and stay near the same percentile line. Growing slower than that is one of the signs doctors check.`);
    out.push(`A ${age}-year-old ${kid} who is tall or short for the class is usually just following a family pattern.`);
  } else if (b === 'puberty') {
    const peak = fastestTeenYear(sex);
    const window = sex === 'female' ? 'between 8 and 13' : 'between 9 and 14';
    out.push(`Puberty usually starts ${window} in ${kids}. Height at ${age} depends a lot on whether the growth spurt has begun, so two healthy ${age}-year-old ${kids} can differ by many centimetres.`);
    if (age < peak.fromAge) {
      out.push(`On the CDC chart the median ${kid} grows fastest between ${peak.fromAge} and ${peak.fromAge + 1}, about ${len(peak.cm)} in that year. At ${age} that is still ahead for most ${kids}.`);
    } else if (age === peak.fromAge) {
      out.push(`This is the fastest year on the CDC chart for ${kids}: the median gains about ${len(peak.cm)} between ${age} and ${age + 1}. One child’s own spurt is usually sharper than the chart average, and can come earlier or later.`);
    } else {
      out.push(`The fastest year on the CDC chart for ${kids} is ${peak.fromAge} to ${peak.fromAge + 1}. After that the median slows: it gains ${len(g.after as number)} in the year after turning ${age}. Late developers may still have their spurt ahead.`);
    }
    out.push('A single percentile reading means less in these years than before or after puberty. The trend over a year tells more.');
  } else {
    if (age >= AGE_MAX) {
      out.push(`The CDC chart ends at 20. The median here, ${both(medianCm(sex, age))}, is the chart’s average adult height for ${sex === 'male' ? 'men' : 'women'} in this US reference group.`);
    } else {
      out.push(`By ${age} most ${kids} are at or close to adult height. The CDC median gains only ${len(g.after as number)} in the year after turning ${age}.`);
    }
    out.push(sex === 'female'
      ? 'Girls are essentially done growing about 4 years after their first period. Girls who started puberty late can still be growing at this age.'
      : 'Some late developers still grow. In one long study, men gained 2.1 cm on average between 18 and 27, and most of that was in those who matured late.');
    out.push('No exercise, food or supplement adds height once the growth plates have closed.');
  }
  return out;
}

export function ageQa(sex: Sex, age: number): Qa[] {
  const kid = sex === 'male' ? 'boy' : 'girl';
  const rows = percentileRows(sex, age);
  const p3 = rows[0]!.cm;
  const p97 = rows[6]!.cm;
  const g = yearlyGrowth(sex, age);
  const qa: Qa[] = [
    {
      q: `How tall is the average ${age}-year-old ${kid}?`,
      a: `${both(medianCm(sex, age))} at exactly ${age} years old. This is the 50th percentile of the CDC 2000 growth chart, which was built from US children.`,
    },
    {
      q: `What height is short or tall for a ${age}-year-old ${kid}?`,
      a: `Below ${both(p3)} is under the 3rd percentile. Above ${both(p97)} is over the 97th percentile. Most healthy ${age}-year-olds are between the two. A height under the 3rd percentile is worth showing a pediatrician.`,
    },
  ];
  if (g.after !== null) {
    qa.push({
      q: `How much does a ${age}-year-old ${kid} grow in a year?`,
      a: `The CDC median rises ${len(g.after)} between ${age} and ${age + 1}. This is the change in the chart average. One child can grow more or less than this in a year, most of all during puberty.`,
    });
  } else {
    qa.push({
      q: `Do ${sex === 'male' ? 'boys' : 'girls'} still grow at ${age}?`,
      a: `Mostly not. The CDC median rises only ${len(g.before as number)} between ${age - 1} and ${age}. ${sex === 'male' ? 'Late developers can gain a little more into their early twenties.' : 'Growth is essentially done about 4 years after the first period.'}`,
    });
  }
  return qa;
}
