/** A local calendar date, 'YYYY-MM-DD'. No time zone: it is the date on the user's wall. */
export type LocalDate = string;
/** A local 24-hour clock time, 'HH:MM'. */
export type ClockTime = string;

export interface SleepRange {
  minHours: number;
  /** null = no upper bound ("7 or more"). */
  maxHours: number | null;
}

export interface SleepTarget extends SleepRange {
  /** The published range counts naps (ages 1-5). */
  includesNaps: boolean;
  source: 'AASM_2016' | 'AASM_SRS_2015';
}

export type ActivityTarget =
  | { kind: 'daily_average'; mvpaMinutesPerDay: number; strengtheningDaysPerWeek: number; source: 'WHO_2020' }
  | { kind: 'weekly_total'; moderateMinutesPerWeek: { min: number; max: number }; strengtheningDaysPerWeek: number; source: 'WHO_2020' };

export interface HabitTargets {
  /** null below the youngest age the source covers. */
  sleep: SleepTarget | null;
  activity: ActivityTarget | null;
}

export type SleepClass = 'in_range' | 'short' | 'long';

export interface SleepEntry {
  /** The date the night is logged under (the app's choice; the morning of waking is usual). */
  date: LocalDate;
  bedtime: ClockTime;
  wake: ClockTime;
}

export interface WeeklySleep {
  nights: number;
  averageHours: number | null;
  classification: SleepClass | null;
}

export interface Streak {
  /** Completed days in the running streak. Frozen days keep it alive but are not counted. */
  current: number;
  longest: number;
  freezeUsedThisWeek: boolean;
  /** There is a streak and today is not yet done. */
  atRisk: boolean;
  /** Missed days a freeze was spent on, oldest first. */
  frozenDays: LocalDate[];
}

export interface HeightEntry {
  date: LocalDate;
  heightCm: number;
}

export interface DayHeight {
  date: LocalDate;
  /** Mean of the day's entries. */
  heightCm: number;
  count: number;
  /** Largest minus smallest entry of the day. */
  spreadCm: number;
  inconsistent: boolean;
}

export type TimeOfDay = 'morning' | 'evening';
/** The new measurement was taken in a different part of the day from the previous one. */
export type TimeOfDayNote = 'morning_after_evening' | 'evening_after_morning';

export type NotificationKind = 'check_in' | 'wind_down' | 'measure_day' | 'food_review';

export interface ReminderSettings {
  checkIn?: { time: ClockTime };
  windDown?: { bedtime: ClockTime; leadMinutes?: number };
  measureDay?: { nextDate: LocalDate; time: ClockTime };
  foodReview?: { time: ClockTime };
}

export interface PlanInput {
  reminders: ReminderSettings;
  /** Local now: 'YYYY-MM-DD' (start of that day) or 'YYYY-MM-DDTHH:MM[:SS]'. */
  now: string;
  /** How far ahead dated one-off notifications are planned. Repeating ones are not bounded by it. */
  daysAhead: number;
  /** Fewer than 64 when the app keeps slots for something else. Never raises the limit. */
  limit?: number;
}

export interface PlannedNotification {
  id: string;
  /** Local time of the first firing, 'YYYY-MM-DDTHH:MM:00', no zone. */
  fireAt: string;
  kind: NotificationKind;
  repeats?: 'daily' | 'monthly';
}

export type RoutineId = 'posture' | 'jumps' | 'strength';
export type EvidenceNote = 'posture_full_measured_height' | 'jumps_build_bone' | 'strength_safe_supervised';

interface ExerciseBase {
  id: string;
  name: string;
  /** One sentence on how to do it. */
  cue: string;
  optional?: true;
}
export type Exercise = (ExerciseBase & { seconds: number }) | (ExerciseBase & { reps: number });

export interface Routine {
  id: RoutineId;
  title: string;
  totalMinutes: number;
  evidenceNote: EvidenceNote;
  exercises: readonly Exercise[];
}

export interface RoutineProgress {
  /** Required exercises done. */
  done: number;
  /** Required exercises in the routine. */
  total: number;
  fraction: number;
  complete: boolean;
  nextExerciseId: string | null;
}
