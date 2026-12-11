import { INestApplication, ValidationPipe, type ValidationPipeOptions } from '@nestjs/common';
import { createValidationException } from './validation-failed.exception';
import { HttpErrorFilter } from './http-error.filter';

/**
 * Validation rules for every request body. Unknown properties are rejected, and values are
 * transformed (trimmed) by each DTO's own @Transform. This object is exported so tests can use the same rules.
 */
export const VALIDATION_PIPE_OPTIONS: ValidationPipeOptions = {
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: createValidationException,
};

/**
 * Applies the global pipes and filters. main.ts and the Supertest tests both call this,
 * so the running app and the tests behave the same way. Call it before app.init() or app.listen().
 */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(new ValidationPipe(VALIDATION_PIPE_OPTIONS));
  app.useGlobalFilters(new HttpErrorFilter());
}
