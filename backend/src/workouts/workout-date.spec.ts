import { describe, expect, it } from 'vitest';
import { isCalendarDate, todayIsoDate } from './workout-date';

describe('isCalendarDate', () => {
  it.each(['2026-12-14', '2024-02-29', '2000-02-29', '1999-12-31'])('accepts the real day %s', (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each([
    ['2026-02-30', 'a day past the end of February'],
    ['2025-02-29', 'a leap day in a common year'],
    ['2026-13-01', 'a month above 12'],
    ['2026-00-10', 'month zero'],
    ['2026-04-31', 'a 31st day in a 30-day month'],
    ['2026-12-00', 'day zero'],
  ])('rejects %s (%s)', (value) => {
    expect(isCalendarDate(value)).toBe(false);
  });

  it.each(['2026-1-5', '26-01-05', '2026/01/05', '05-01-2026', '2026-01-05T10:00', '', ' 2026-01-05'])(
    'rejects text that is not YYYY-MM-DD: "%s"',
    (value) => {
      expect(isCalendarDate(value)).toBe(false);
    },
  );
});

describe('todayIsoDate', () => {
  it('formats the local calendar day as YYYY-MM-DD with zero padding', () => {
    // Built from local parts, so the test reads the same calendar day whatever the machine's time zone is.
    expect(todayIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(todayIsoDate(new Date(2026, 11, 14, 0, 1))).toBe('2026-12-14');
  });

  it('defaults to the current day', () => {
    const now = new Date();
    const expected = todayIsoDate(now);
    expect(todayIsoDate()).toBe(expected);
  });
});
