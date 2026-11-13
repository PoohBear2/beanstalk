/** Local calendar day as YYYY-MM-DD. */
export function localDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Local timestamp without zone, e.g. 2026-11-12T08:05:00. */
export function localStamp(d: Date = new Date()): string {
  return `${localDay(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}
/** Age in years (fractional) on a day, from a YYYY-MM-DD birth date. */
export function ageYearsOn(dob: string, on: string = localDay()): number {
  const ms = Date.parse(`${on.slice(0, 10)}T00:00:00Z`) - Date.parse(`${dob}T00:00:00Z`);
  return ms / (365.25 * 24 * 3600 * 1000);
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A day as people say it: "Dec 12", with the year only when it is not this one. */
export function niceDay(day: string, today: string = localDay()): string {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number) as [number, number, number];
  return `${MONTHS[m - 1]} ${d}${String(y) === today.slice(0, 4) ? '' : `, ${y}`}`;
}
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return localDay(d);
}
