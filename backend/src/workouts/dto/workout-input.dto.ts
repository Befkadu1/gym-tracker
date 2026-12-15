import { Transform } from 'class-transformer';
import { IsDefined, IsOptional, IsString, MaxLength, ValidateBy, type ValidationOptions } from 'class-validator';
import { isCalendarDate, todayIsoDate } from '../workout-date';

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

  /** Optional short label. Surrounding spaces are removed; a blank string means "no name", so it becomes null. */
  @Transform(({ value }: { value: unknown }) => {
    const trimmed = typeof value === 'string' ? value.trim() : value;
    return trimmed === '' ? null : trimmed;
  })
  @IsOptional()
  @IsString({ message: 'name must be a string' })
  @MaxLength(100, { message: 'name must be at most 100 characters' })
  name?: string | null;

  /** Optional. A blank string means "no notes", so it becomes null. */
  @Transform(({ value }: { value: unknown }) => {
    const trimmed = typeof value === 'string' ? value.trim() : value;
    return trimmed === '' ? null : trimmed;
  })
  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  @MaxLength(1000, { message: 'notes must be at most 1000 characters' })
  notes?: string | null;
}
