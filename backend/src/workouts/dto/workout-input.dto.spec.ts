import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VALIDATION_PIPE_OPTIONS } from '../../common/configure-app';
import { ValidationDetail, ValidationFailedException } from '../../common/validation-failed.exception';
import { todayIsoDate } from '../workout-date';
import { WorkoutInputDto } from './workout-input.dto';

// The tests use the same pipe options as the running app, so they check the real validation path.
const pipe = new ValidationPipe(VALIDATION_PIPE_OPTIONS);
const metadata: ArgumentMetadata = { type: 'body', metatype: WorkoutInputDto };

/**
 * A fixed instant so the future-date tests do not depend on the day or the machine's time zone. Noon UTC is
 * 13:00 on 14 December in Stockholm, so "today" is 2026-12-14 there too.
 */
const FIXED_TODAY = new Date('2026-12-14T12:00:00Z');

async function accept(body: unknown): Promise<WorkoutInputDto> {
  const result: unknown = await pipe.transform(body, metadata);
  return result as WorkoutInputDto;
}

async function rejectWith(body: unknown): Promise<readonly ValidationDetail[]> {
  try {
    await pipe.transform(body, metadata);
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationFailedException);
    return (error as ValidationFailedException).details;
  }
  throw new Error('Expected validation to fail');
}

describe('WorkoutInputDto validation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_TODAY);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('accepts a valid date with notes', async () => {
    const dto = await accept({ performedOn: '2026-12-10', notes: 'Push day' });

    expect(dto).toMatchObject({ performedOn: '2026-12-10', notes: 'Push day' });
  });

  it('accepts today', async () => {
    const dto = await accept({ performedOn: todayIsoDate(FIXED_TODAY) });

    expect(dto.performedOn).toBe('2026-12-14');
  });

  it('accepts a date far in the past, so workouts can be logged retrospectively', async () => {
    const dto = await accept({ performedOn: '2019-03-01' });

    expect(dto.performedOn).toBe('2019-03-01');
  });

  it('rejects tomorrow', async () => {
    const details = await rejectWith({ performedOn: '2026-12-15' });

    expect(details).toEqual([{ field: 'performedOn', message: 'performedOn cannot be in the future' }]);
  });

  it('rejects a date that does not exist', async () => {
    const details = await rejectWith({ performedOn: '2026-02-30' });

    expect(details).toEqual([
      { field: 'performedOn', message: 'performedOn must be a valid calendar date in YYYY-MM-DD format' },
    ]);
  });

  it('rejects a timestamp where a calendar date is expected', async () => {
    const details = await rejectWith({ performedOn: '2026-12-10T10:00:00Z' });

    expect(details[0]).toMatchObject({ field: 'performedOn' });
  });

  it('requires performedOn', async () => {
    const details = await rejectWith({ notes: 'no date' });

    expect(details).toEqual([{ field: 'performedOn', message: 'performedOn is required' }]);
  });

  it('rejects a performedOn that is not a string', async () => {
    const details = await rejectWith({ performedOn: 20261210 });

    expect(details[0]).toMatchObject({ field: 'performedOn' });
  });

  it('accepts a body without notes and stores nothing extra', async () => {
    const dto = await accept({ performedOn: '2026-12-10' });

    expect(dto.notes).toBeUndefined();
  });

  it('turns blank notes into null', async () => {
    const dto = await accept({ performedOn: '2026-12-10', notes: '   ' });

    expect(dto.notes).toBeNull();
  });

  it('trims notes', async () => {
    const dto = await accept({ performedOn: '2026-12-10', notes: '  Leg day  ' });

    expect(dto.notes).toBe('Leg day');
  });

  it('accepts notes of exactly 1,000 characters', async () => {
    const dto = await accept({ performedOn: '2026-12-10', notes: 'a'.repeat(1000) });

    expect(dto.notes).toHaveLength(1000);
  });

  it('rejects notes of 1,001 characters', async () => {
    const details = await rejectWith({ performedOn: '2026-12-10', notes: 'a'.repeat(1001) });

    expect(details).toEqual([{ field: 'notes', message: 'notes must be at most 1000 characters' }]);
  });

  it('accepts a workout name and keeps it separate from notes', async () => {
    const dto = await accept({ performedOn: '2026-12-10', name: 'Push Day', notes: 'Felt strong' });

    expect(dto).toMatchObject({ name: 'Push Day', notes: 'Felt strong' });
  });

  it('accepts a body without a name, and the name stays undefined', async () => {
    const dto = await accept({ performedOn: '2026-12-10' });

    expect(dto.name).toBeUndefined();
  });

  it('turns a blank name into null', async () => {
    const dto = await accept({ performedOn: '2026-12-10', name: '   ' });

    expect(dto.name).toBeNull();
  });

  it('trims the name', async () => {
    const dto = await accept({ performedOn: '2026-12-10', name: '  Leg Day  ' });

    expect(dto.name).toBe('Leg Day');
  });

  it('accepts a name of exactly 100 characters', async () => {
    const dto = await accept({ performedOn: '2026-12-10', name: 'a'.repeat(100) });

    expect(dto.name).toHaveLength(100);
  });

  it('rejects a name of 101 characters', async () => {
    const details = await rejectWith({ performedOn: '2026-12-10', name: 'a'.repeat(101) });

    expect(details).toEqual([{ field: 'name', message: 'name must be at most 100 characters' }]);
  });

  it('rejects a name that is not a string', async () => {
    const details = await rejectWith({ performedOn: '2026-12-10', name: 42 });

    expect(details[0]).toMatchObject({ field: 'name' });
  });

  it('rejects an unknown property', async () => {
    const details = await rejectWith({ performedOn: '2026-12-10', title: 'Not allowed here' });

    expect(details[0]).toMatchObject({ field: 'title' });
  });

  describe('"today" in Europe/Stockholm', () => {
    it('rejects the next Stockholm day while it is still 23:30 on the day before, in winter time', async () => {
      vi.setSystemTime(new Date('2026-12-14T22:30:00Z'));

      const details = await rejectWith({ performedOn: '2026-12-15' });

      expect(details).toEqual([{ field: 'performedOn', message: 'performedOn cannot be in the future' }]);
    });

    it('accepts that day once it is 00:30 there, in winter time', async () => {
      vi.setSystemTime(new Date('2026-12-14T23:30:00Z'));

      const dto = await accept({ performedOn: '2026-12-15' });

      expect(dto.performedOn).toBe('2026-12-15');
    });

    it('accepts the next day once it is 00:30 in Stockholm, in summer time', async () => {
      vi.setSystemTime(new Date('2026-06-30T22:30:00Z'));

      const dto = await accept({ performedOn: '2026-07-01' });

      expect(dto.performedOn).toBe('2026-07-01');
    });
  });

  describe('trimming to null', () => {
    // Each value is whitespace only, so after trimming it has nothing left and must become null.
    it.each([
      ['a tab', '\t'],
      ['a newline', '\n'],
      ['spaces', '  '],
      ['a non-breaking space', ' '],
      ['a byte order mark', '﻿'],
    ])('turns a name of %s into null', async (_label, name) => {
      const dto = await accept({ performedOn: '2026-12-10', name });

      expect(dto.name).toBeNull();
    });

    it.each([
      ['a tab', '\t'],
      ['a newline', '\n'],
      ['spaces', '  '],
      ['a non-breaking space', ' '],
      ['a byte order mark', '﻿'],
    ])('turns notes of %s into null', async (_label, notes) => {
      const dto = await accept({ performedOn: '2026-12-10', notes });

      expect(dto.notes).toBeNull();
    });

    it('trims a non-breaking space around a name', async () => {
      const dto = await accept({ performedOn: '2026-12-10', name: ' Push Day\t' });

      expect(dto.name).toBe('Push Day');
    });
  });

  describe('length in Unicode code points', () => {
    const emoji = '\u{1F600}'; // one code point, two UTF-16 units

    it('accepts a name of 60 emoji, which is 60 characters', async () => {
      const name = emoji.repeat(60);

      const dto = await accept({ performedOn: '2026-12-10', name });

      expect(dto.name).toBe(name);
    });

    it('rejects a name of 101 emoji', async () => {
      const details = await rejectWith({ performedOn: '2026-12-10', name: emoji.repeat(101) });

      expect(details).toEqual([{ field: 'name', message: 'name must be at most 100 characters' }]);
    });

    it('accepts notes of 1,000 emoji', async () => {
      const dto = await accept({ performedOn: '2026-12-10', notes: emoji.repeat(1000) });

      expect(dto.notes).toHaveLength(2000);
    });

    it('rejects notes of 1,001 emoji', async () => {
      const details = await rejectWith({ performedOn: '2026-12-10', notes: emoji.repeat(1001) });

      expect(details).toEqual([{ field: 'notes', message: 'notes must be at most 1000 characters' }]);
    });
  });

  describe('four-digit years', () => {
    it('accepts a date in year 0050, which Postgres also accepts', async () => {
      const dto = await accept({ performedOn: '0050-01-01' });

      expect(dto.performedOn).toBe('0050-01-01');
    });

    it('rejects year 0000, which Postgres rejects', async () => {
      const details = await rejectWith({ performedOn: '0000-01-01' });

      expect(details).toEqual([
        { field: 'performedOn', message: 'performedOn must be a valid calendar date in YYYY-MM-DD format' },
      ]);
    });
  });
});
