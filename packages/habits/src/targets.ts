import { PUBLISHED } from './assumptions';
import type { ActivityTarget, HabitTargets, SleepTarget } from './types';

/** Daily sleep and activity targets for an age, from the AASM consensus statements and the WHO 2020 guidelines. */
export function habitTargets(ageYears: number): HabitTargets {
  if (!Number.isFinite(ageYears) || ageYears < 0) throw new RangeError(`Not an age: ${ageYears}`);
  return { sleep: sleepTarget(ageYears), activity: activityTarget(ageYears) };
}

function sleepTarget(age: number): SleepTarget | null {
  const s = PUBLISHED.sleepHours;
  if (age >= s.adult.minAge) return { minHours: s.adult.minHours, maxHours: null, includesNaps: false, source: 'AASM_SRS_2015' };
  const band = age >= s.teen.minAge ? s.teen : age >= s.child.minAge ? s.child : age >= s.preschool.minAge ? s.preschool : age >= s.toddler.minAge ? s.toddler : null;
  if (!band) return null;
  return { minHours: band.minHours, maxHours: band.maxHours, includesNaps: age < s.child.minAge, source: 'AASM_2016' };
}

function activityTarget(age: number): ActivityTarget | null {
  const a = PUBLISHED.activity;
  if (age >= a.adult.minAge) {
    return { kind: 'weekly_total', moderateMinutesPerWeek: { ...a.adult.moderateMinutesPerWeek }, strengtheningDaysPerWeek: a.adult.strengtheningDaysPerWeek, source: 'WHO_2020' };
  }
  if (age >= a.youth.minAge) {
    return { kind: 'daily_average', mvpaMinutesPerDay: a.youth.mvpaMinutesPerDay, strengtheningDaysPerWeek: a.youth.strengtheningDaysPerWeek, source: 'WHO_2020' };
  }
  return null;
}
