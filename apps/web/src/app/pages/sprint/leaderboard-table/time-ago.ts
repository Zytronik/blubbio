const DAY_S = 24 * 60 * 60;
// Largest first; a month is 30.44 days on average.
const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365.25 * DAY_S],
  ['month', 30.44 * DAY_S],
  ['week', 7 * DAY_S],
  ['day', DAY_S],
  ['hour', 60 * 60],
  ['minute', 60],
];
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

// `just now`, `5 minutes ago`, `yesterday`, `3 weeks ago`
export function timeAgo(iso: string, now: number): string {
  const seconds = (now - Date.parse(iso)) / 1000;
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  }
  return 'just now';
}
