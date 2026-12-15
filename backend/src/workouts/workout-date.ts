/** Matches the shape YYYY-MM-DD only. The calendar check is done separately by isCalendarDate. */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The single-user app's calendar. "Today" for the future-date rule is the day in this zone, so the result
 * is the same whatever time zone the server runs in.
 */
const LOCAL_CALENDAR_ZONE = 'Europe/Stockholm';

/** Built once. Intl applies CET or CEST for the given instant, so no offset is hardcoded. */
const calendarDayFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: LOCAL_CALENDAR_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * True for a real calendar day in YYYY-MM-DD form. Rejects impossible days such as 2026-02-30, which
 * JavaScript's Date would otherwise roll over into March. Years 0001 to 9999 are valid. Year 0000 is not
 * a day in the Postgres date type either. The year is set with setUTCFullYear because Date.UTC maps
 * years 0 to 99 to 1900 to 1999.
 */
export function isCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1) {
    return false;
  }
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Today's date in Europe/Stockholm, as YYYY-MM-DD. The instant is passed in so tests can fix it. The
 * default is the current instant. Because the format is fixed-width, two values in this form can be
 * compared as plain strings to see which day is earlier.
 */
export function todayIsoDate(now: Date = new Date()): string {
  const parts = calendarDayFormat.formatToParts(now);
  const valueOf = (type: 'year' | 'month' | 'day'): string => {
    const part = parts.find((candidate) => candidate.type === type);
    if (part === undefined) {
      throw new Error(`Intl did not return a ${type} for ${LOCAL_CALENDAR_ZONE}`);
    }
    return part.value;
  };
  return `${valueOf('year')}-${valueOf('month')}-${valueOf('day')}`;
}
