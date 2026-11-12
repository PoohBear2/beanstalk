/** Result text for each calculator, as small HTML strings built only from numbers and fixed words. */
import type { Unit } from '../config';
import { afterFirstPeriod, familyRange, farBelowFamily, percentileNow, projectionRange, type Sex } from './calc';
import { percentileLabel } from './form';
import { formatCm, formatFtIn, formatHeight, formatLength } from './units';

const kids = (sex: Sex): string => (sex === 'male' ? 'boys' : 'girls');

/** Chosen unit as the headline, the other unit for the small print. */
function pair(cm: number, unit: Unit): [string, string] {
  return unit === 'cm' ? [formatCm(cm), formatFtIn(cm)] : [formatFtIn(cm), formatCm(cm)];
}

function rangePair(lowCm: number, highCm: number, unit: Unit): [string, string] {
  const cm = `${lowCm.toFixed(1)} to ${formatCm(highCm)}`;
  const ft = `${formatFtIn(lowCm)} to ${formatFtIn(highCm)}`;
  return unit === 'cm' ? [cm, ft] : [ft, cm];
}

function stat(k: string, v: string, d: string, cls = ''): string {
  return `<div class="stat${cls ? ` ${cls}` : ''}"><p class="k">${k}</p><p class="v">${v}</p><p class="d">${d}</p></div>`;
}

const note = (text: string): string => `<p class="note">${text}</p>`;

export function percentileHtml(sex: Sex, ageYears: number, heightCm: number, unit: Unit): string {
  const r = percentileNow(sex, ageYears, heightCm);
  const label = percentileLabel(r.percentile);
  const headline = `${label.charAt(0).toUpperCase()}${label.slice(1)} percentile`;
  const compare =
    r.percentile < 1 ? `Shorter than 99 in 100 ${kids(sex)} this age.`
    : r.percentile > 99 ? `Taller than 99 in 100 ${kids(sex)} this age.`
    : `Taller than about ${Math.round(r.percentile)} in 100 ${kids(sex)} this age.`;
  let html = stat('Height percentile today', headline, `${compare} The middle height at this age is ${formatHeight(r.medianCm, unit)}.`);
  if (r.belowMinus2Sd) {
    html += note('This height is more than 2 standard deviations below average. That is below about the 3rd percentile, and it is one of the signs doctors check. Most children this size are healthy. It is still worth showing a pediatrician.');
  }
  return html;
}

export function projectionHtml(sex: Sex, ageYears: number, heightCm: number, unit: Unit): string {
  const r = projectionRange(sex, ageYears, heightCm);
  if (r.adult) {
    const [main, alt] = pair(heightCm, unit);
    const extra = sex === 'male' ? ' In one study, men gained about 2 cm on average between 18 and 27. Most of that was in late developers.' : '';
    return stat('Adult height', main, `${alt}. At 18 and over, growth is finished or nearly finished.${extra}`);
  }
  const [main, alt] = rangePair(r.lowCm, r.highCm, unit);
  const wider = r.widened ? ' The range is wider at this age because puberty starts at different times.' : '';
  return stat(
    'If today’s percentile holds to adulthood',
    main,
    `${alt}. Middle of the range: ${formatHeight(r.pointCm, unit)}. This is a wide 90% range. It only assumes the same CDC percentile at age 20. It does not use weight or parents.${wider}`,
  );
}

export function familyHtml(sex: Sex, motherCm: number, fatherCm: number, unit: Unit): string {
  const f = familyRange(sex, motherCm, fatherCm);
  const [main, alt] = rangePair(f.lowCm, f.highCm, unit);
  return stat(
    'Mid-parental range',
    main,
    `${alt}. Target: ${formatHeight(f.targetCm, unit)}. Most children of parents this tall end up inside this range. Some end up outside it.`,
  );
}

export interface PredictorInput { sex: Sex; ageYears: number; heightCm: number; motherCm: number | null; fatherCm: number | null }

export function predictorHtml(i: PredictorInput, unit: Unit): string {
  let html = percentileHtml(i.sex, i.ageYears, i.heightCm, unit) + projectionHtml(i.sex, i.ageYears, i.heightCm, unit);
  if (i.motherCm !== null && i.fatherCm !== null) {
    html += familyHtml(i.sex, i.motherCm, i.fatherCm, unit);
    const p = projectionRange(i.sex, i.ageYears, i.heightCm);
    if (!p.adult && farBelowFamily(p.pointCm, familyRange(i.sex, i.motherCm, i.fatherCm).targetCm)) {
      html += note('The percentile projection is more than 10 cm (4 in) below the mid-parental target. That is one of the signs doctors check. It is worth showing a pediatrician.');
    }
  } else {
    html += `<p class="small">${i.motherCm !== null || i.fatherCm !== null ? 'Add the other parent’s height' : 'Add both parents’ heights'} to see the mid-parental range.</p>`;
  }
  html += stat(
    'Personal estimate',
    'In the app',
    'The app uses height, weight and both parents’ heights together (the Khamis-Roche method). It gives one estimate with a narrower 90% range. <a href="/khamis-roche-calculator/">How the method works</a>.',
    'locked',
  );
  return html;
}

export function menarcheHtml(menarcheAgeYears: number, ageYears: number, heightCm: number, unit: Unit): string {
  const r = afterFirstPeriod(menarcheAgeYears, ageYears, heightCm);
  if (r.done) {
    return stat('Expected growth left', 'Little or none', `Girls are essentially done growing about 4 years after the first period. Adult height is likely close to ${formatHeight(heightCm, unit)}.`);
  }
  const group = menarcheAgeYears < 11 ? 'before age 11' : menarcheAgeYears > 13 ? 'after age 13' : 'between 11 and 13';
  return (
    stat('Expected growth left', `About ${formatLength(r.meanCm, unit).replace(/ \(.*/, '')}`, `${formatLength(r.meanCm, unit)} on average, for a first period ${group}. Most girls have less than ${formatLength(r.highCm, unit)} left.`) +
    stat('Likely adult height', `About ${pair(r.adultMeanCm, unit)[0]}`, `${pair(r.adultMeanCm, unit)[1]}. Most likely between ${formatHeight(heightCm, unit)} and ${formatHeight(r.adultHighCm, unit)}. These are averages from one study, not a promise.`)
  );
}
