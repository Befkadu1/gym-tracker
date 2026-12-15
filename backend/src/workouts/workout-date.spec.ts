import { afterEach, describe, expect, it, vi } from 'vitest';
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

  // Years 0 to 99 must not be shifted to 1900 to 1999. Postgres accepts 0050-01-01 (year 50 AD), so the
  // DTO accepts it too. Postgres rejects year 0000 ("date/time field value out of range"), so this rejects it.
  it.each(['0001-01-01', '0050-01-01', '0099-12-31', '9999-12-31'])('accepts the four-digit year in %s', (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each([
    ['0000-01-01', 'year zero, which Postgres rejects'],
    ['0000-02-30', 'year zero and an impossible day'],
    ['0050-02-30', 'an impossible day in an early year'],
  ])('rejects %s (%s)', (value) => {
    expect(isCalendarDate(value)).toBe(false);
  });
});

describe('todayIsoDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Each case is an instant (UTC) and the Stockholm calendar day it falls on. CET is UTC+1 in winter
  // and CEST is UTC+2 in summer, so the boundary moves with the season.
  it.each([
    ['2026-12-14T22:30:00Z', '2026-12-14', '23:30 on 14 Dec in winter time'],
    ['2026-12-14T23:30:00Z', '2026-12-15', '00:30 on 15 Dec in winter time'],
    ['2026-06-30T21:30:00Z', '2026-06-30', '23:30 on 30 Jun in summer time'],
    ['2026-06-30T22:30:00Z', '2026-07-01', '00:30 on 1 Jul in summer time'],
  ])('uses the Stockholm day: %s is %s (%s)', (instant, expected) => {
    expect(todayIsoDate(new Date(instant))).toBe(expected);
  });

  it('defaults to the current instant, read from the injected system time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T23:30:00Z'));

    expect(todayIsoDate()).toBe('2026-12-15');
  });

  it.each(['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati'])(
    'gives the same Stockholm day when the process time zone is %s',
    (zone) => {
      // Node reads process.env.TZ when it is changed, so this really moves the machine's zone.
      const previous = process.env.TZ;
      process.env.TZ = zone;
      try {
        expect(todayIsoDate(new Date('2026-12-14T23:30:00Z'))).toBe('2026-12-15');
        expect(todayIsoDate(new Date('2026-06-30T22:30:00Z'))).toBe('2026-07-01');
      } finally {
        if (previous === undefined) {
          delete process.env.TZ;
        } else {
          process.env.TZ = previous;
        }
      }
    },
  );
});
