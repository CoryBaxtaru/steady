/** Dates are stored as local-time keys like "2026-11-17". */

/** The app's text is English, so dates are too (day before month). */
const LOCALE = 'en-GB';

export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Noon local time, so daylight-saving shifts never change the day. */
export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000);
}

export function formatDay(key: string, style: 'long' | 'short' | 'weekday' = 'short'): string {
  const d = parseKey(key);
  if (style === 'weekday') return d.toLocaleDateString(LOCALE, { weekday: 'short' });
  if (style === 'long') return d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
}
