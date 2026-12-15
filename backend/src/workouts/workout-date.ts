/** Matches the shape YYYY-MM-DD only. The calendar check is done separately by isCalendarDate. */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * True for a real calendar day in YYYY-MM-DD form. Rejects impossible days such as 2026-02-30, which
 * JavaScript's Date would otherwise roll over into March.
 */
export function isCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Today's date in the server's local time zone, as YYYY-MM-DD. Because the format is fixed-width, two
 * values in this form can be compared as plain strings to see which day is earlier.
 */
export function todayIsoDate(now: Date = new Date()): string {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
