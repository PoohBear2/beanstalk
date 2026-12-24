/** Everything a badge can be earned from. All of it is counted from what is already stored on the phone. */
export interface Stats {
  checkInDays: number;
  longestStreak: number;
  sleepNights: number;
  sleepInRange: number;
  routinesDone: number;
  posture: number;
  jumps: number;
  strength: number;
  /** Days with all three routines finished. */
  fullDays: number;
  foodDays: number;
  measurements: number;
  activeGoalDays: number;
  goalSet: boolean;
}
export const EMPTY_STATS: Stats = { checkInDays: 0, longestStreak: 0, sleepNights: 0, sleepInRange: 0, routinesDone: 0, posture: 0, jumps: 0, strength: 0, fullDays: 0, foodDays: 0, measurements: 0, activeGoalDays: 0, goalSet: false };

export type Rarity = 'common' | 'rare' | 'epic';
export interface Achievement { id: string; title: string; how: string; rarity: Rarity; glyph: string; progress: (s: Stats) => number; target: number }

const tiers = (base: string, glyph: string, key: keyof Stats, rows: [number, string, string, Rarity][]): Achievement[] =>
  rows.map(([target, title, how, rarity]) => ({ id: `${base}_${target}`, title, how, rarity, glyph, target, progress: (s) => Number(s[key]) }));

export const ACHIEVEMENTS: readonly Achievement[] = [
  ...tiers('checkin', '🌱', 'checkInDays', [[1, 'First leaf', 'Check in on 1 day', 'common'], [7, 'One week in', 'Check in on 7 days', 'common'], [30, 'Month of days', 'Check in on 30 days', 'rare'], [100, 'Hundred days', 'Check in on 100 days', 'epic']]),
  ...tiers('streak', '🔥', 'longestStreak', [[3, 'Three in a row', 'Reach a 3-day streak', 'common'], [7, 'Full week', 'Reach a 7-day streak', 'common'], [14, 'Fortnight', 'Reach a 14-day streak', 'rare'], [30, 'Unbroken month', 'Reach a 30-day streak', 'epic']]),
  ...tiers('sleep', '🌙', 'sleepNights', [[1, 'Lights out', 'Log 1 night of sleep', 'common'], [7, 'Week of nights', 'Log 7 nights', 'common'], [30, 'Sleep keeper', 'Log 30 nights', 'rare']]),
  ...tiers('rested', '😴', 'sleepInRange', [[5, 'Well rested', 'Hit your sleep range 5 times', 'common'], [20, 'Deep sleeper', 'Hit your sleep range 20 times', 'rare']]),
  ...tiers('routine', '⭐', 'routinesDone', [[1, 'Warmed up', 'Finish 1 routine', 'common'], [10, 'Level up', 'Finish 10 routines', 'common'], [50, 'Regular', 'Finish 50 routines', 'rare'], [150, 'Unstoppable', 'Finish 150 routines', 'epic']]),
  ...tiers('posture', '🧍', 'posture', [[5, 'Standing tall', 'Finish Posture reset 5 times', 'common'], [25, 'Straight back', 'Finish Posture reset 25 times', 'rare']]),
  ...tiers('jumps', '🦘', 'jumps', [[5, 'Spring', 'Finish Bone-building jumps 5 times', 'common'], [25, 'Bone builder', 'Finish Bone-building jumps 25 times', 'rare']]),
  ...tiers('strength', '💪', 'strength', [[5, 'Strong start', 'Finish Strength basics 5 times', 'common'], [25, 'Solid', 'Finish Strength basics 25 times', 'rare']]),
  ...tiers('full', '🏆', 'fullDays', [[1, 'Clean sweep', 'Finish all three routines in one day', 'rare'], [7, 'Seven sweeps', 'Do that on 7 days', 'epic']]),
  ...tiers('food', '🥗', 'foodDays', [[1, 'First bite', 'Log food on 1 day', 'common'], [7, 'Food week', 'Log food on 7 days', 'common'], [30, 'Food month', 'Log food on 30 days', 'rare']]),
  ...tiers('measure', '📏', 'measurements', [[2, 'Second mark', 'Measure twice', 'common'], [6, 'On the chart', 'Measure 6 times', 'rare'], [12, 'Year of marks', 'Measure 12 times', 'epic']]),
  ...tiers('active', '🏃', 'activeGoalDays', [[1, 'Out of breath', 'Hit your active minutes on 1 day', 'common'], [10, 'Mover', 'Hit your active minutes on 10 days', 'common'], [40, 'Always moving', 'Hit your active minutes on 40 days', 'rare']]),
  { id: 'goal', title: 'Eyes up', how: 'Set a goal height', rarity: 'common', glyph: '🎯', target: 1, progress: (s) => (s.goalSet ? 1 : 0) },
];

export interface Earned { a: Achievement; earned: boolean; fraction: number; have: number }
export function evaluate(s: Stats): Earned[] {
  return ACHIEVEMENTS.map((a) => {
    const have = Math.min(a.target, a.progress(s));
    return { a, have, earned: have >= a.target, fraction: have / a.target };
  });
}
export const earnedCount = (s: Stats): number => evaluate(s).filter((e) => e.earned).length;
/** The unearned badge closest to done: what to do next. */
export function nextUp(s: Stats): Earned | null {
  const open = evaluate(s).filter((e) => !e.earned);
  if (open.length === 0) return null;
  return open.reduce((best, e) => (e.fraction > best.fraction ? e : best));
}
