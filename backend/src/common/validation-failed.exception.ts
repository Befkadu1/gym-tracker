import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

export interface ValidationDetail {
  field: string;
  message: string;
}

/** Thrown by the global ValidationPipe. The error filter turns it into a validation_failed response. */
export class ValidationFailedException extends BadRequestException {
  constructor(public readonly details: readonly ValidationDetail[]) {
    super('Request validation failed');
  }
}

/**
 * Converts class-validator errors into one detail per field. Each field reports only its first
 * failing rule, so a missing name gives one message, not one per decorator.
 */
export function createValidationException(errors: ValidationError[]): ValidationFailedException {
  const details = errors.map((error) => ({
    field: error.property,
    message: Object.values(error.constraints ?? {})[0] ?? `${error.property} is invalid`,
  }));
  return new ValidationFailedException(details);
}
