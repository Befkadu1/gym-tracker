import { Transform } from 'class-transformer';
import { IsDefined, IsOptional, IsString, ValidateBy, type ValidationOptions } from 'class-validator';
import { isCalendarDate, todayIsoDate } from '../workout-date';

/**
 * Trims the value with JavaScript trim(), then turns a blank result into null. trim() removes spaces, tabs,
 * line breaks, non-breaking spaces and the byte order mark. The database CHECK on name uses the same set
 * (see the workouts migration), so a name the DTO stores is never blank to the database.
 */
function trimToNull({ value }: { value: unknown }): unknown {
  const trimmed = typeof value === 'string' ? value.trim() : value;
  return trimmed === '' ? null : trimmed;
}

/**
 * Passes when the value has at most `max` Unicode code points. This counts the way varchar(n) does in
 * Postgres, so one emoji is one character. A plain string length would count an emoji as two.
 * Non-strings are left to IsString, which reports them.
 */
function HasMaxCodePoints(max: number, validationOptions?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'hasMaxCodePoints',
      validator: {
        validate: (value: unknown): boolean => typeof value !== 'string' || Array.from(value).length <= max,
      },
    },
    validationOptions,
  );
}

/** Passes when the value is a real calendar date. Non-dates are left to IsCalendarDate, which reports them. */
function IsCalendarDate(validationOptions?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isCalendarDate',
      validator: {
        validate: (value: unknown): boolean => typeof value === 'string' && isCalendarDate(value),
      },
    },
    validationOptions,
  );
}

/**
 * Rejects a real calendar date that is after today. Dates that are not valid calendar dates pass here, so
 * only IsCalendarDate reports them. Dates are compared as YYYY-MM-DD strings, which sort in date order.
 */
function IsNotFutureDate(validationOptions?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isNotFutureDate',
      validator: {
        validate: (value: unknown): boolean =>
          typeof value !== 'string' || !isCalendarDate(value) || value <= todayIsoDate(),
      },
    },
    validationOptions,
  );
}

/**
 * The fields a client sends to create a workout. Validation runs after the @Transform steps.
 * Decorators run bottom-up, so the bottom-most rule is checked first and the error filter reports
 * the first failing rule for each field.
 */
export class WorkoutInputDto {
  @IsNotFutureDate({ message: 'performedOn cannot be in the future' })
  @IsCalendarDate({ message: 'performedOn must be a valid calendar date in YYYY-MM-DD format' })
  @IsString({ message: 'performedOn must be a string' })
  @IsDefined({ message: 'performedOn is required' })
  performedOn!: string;

  /** Optional short label. Surrounding whitespace is removed; whitespace only means "no name", so it becomes null. */
  @Transform(trimToNull)
  @IsOptional()
  @IsString({ message: 'name must be a string' })
  @HasMaxCodePoints(100, { message: 'name must be at most 100 characters' })
  name?: string | null;

  /** Optional. Surrounding whitespace is removed; whitespace only means "no notes", so it becomes null. */
  @Transform(trimToNull)
  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  @HasMaxCodePoints(1000, { message: 'notes must be at most 1000 characters' })
  notes?: string | null;
}
