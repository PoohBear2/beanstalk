/** Calendar arithmetic on local date strings. No Date object ever meets a time zone: UTC is used only as a day counter. */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{1,2}):(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Days since 1970-01-01 for a 'YYYY-MM-DD' string; null when it is not a real date. */
export function dayNumber(date: string): number | null {
  const m = DATE_RE.exec(date);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  return Date.UTC(y, mo - 1, d) / MS_PER_DAY;
}

export function requireDayNumber(date: string): number {
  const n = dayNumber(date);
  if (n === null) throw new RangeError(`Not a date (YYYY-MM-DD): ${date}`);
  return n;
}

export function dateFromDayNumber(n: number): string {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
}

/** A number that is the same for every day of one ISO week (Monday to Sunday) and one higher the next week. */
export function isoWeekIndex(dayNum: number): number {
  return Math.floor((dayNum + 3) / 7); // 1970-01-01 was a Thursday
}

/** month is 1-12. */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The same day of the month `months` later, clamped to the length of that month. */
export function addMonthsClamped(date: string, months: number): string {
  requireDayNumber(date);
  const y = Number(date.slice(0, 4)), mo = Number(date.slice(5, 7)), d = Number(date.slice(8, 10));
  const index = y * 12 + (mo - 1) + months;
  const ny = Math.floor(index / 12), nm = (index % 12) + 1;
  return `${pad(ny, 4)}-${pad(nm)}-${pad(Math.min(d, daysInMonth(ny, nm)))}`;
}

/** Minutes after midnight for 'HH:MM'; null when it is not a clock time. */
export function clockMinutes(time: string): number | null {
  const m = TIME_RE.exec(time);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  return h > 23 || min > 59 ? null : h * 60 + min;
}

export function requireClockMinutes(time: string): number {
  const n = clockMinutes(time);
  if (n === null) throw new RangeError(`Not a time (HH:MM): ${time}`);
  return n;
}

export function clockFromMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}
