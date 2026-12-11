import {
  ArgumentsHost,
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError } from './errors/conflict.error';
import { NotFoundError } from './errors/not-found.error';
import { HttpErrorFilter } from './http-error.filter';
import { ValidationFailedException } from './validation-failed.exception';

/** Records the status and body the filter sends, so the tests can check the exact shape. */
function fakeHost(): { host: ArgumentsHost; sent: () => { status: number; body: unknown } } {
  let status = 0;
  let body: unknown;
  const response = {
    status(code: number) {
      status = code;
      return {
        json(value: unknown) {
          body = value;
        },
      };
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response, getRequest: () => ({}) }),
  } as unknown as ArgumentsHost;
  return { host, sent: () => ({ status, body }) };
}

describe('HttpErrorFilter', () => {
  let filter: HttpErrorFilter;

  beforeEach(() => {
    filter = new HttpErrorFilter();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('turns a validation failure into a 400 validation_failed body with details', () => {
    const { host, sent } = fakeHost();

    filter.catch(
      new ValidationFailedException([{ field: 'name', message: 'name must be a string' }]),
      host,
    );

    expect(sent()).toEqual({
      status: 400,
      body: {
        statusCode: 400,
        code: 'validation_failed',
        message: 'Request validation failed.',
        details: [{ field: 'name', message: 'name must be a string' }],
      },
    });
  });

  it('turns a ConflictError into a 409 body that carries the error\'s own code, without details', () => {
    const { host, sent } = fakeHost();

    filter.catch(new ConflictError('exercise_name_taken', 'An exercise with this name already exists.'), host);

    expect(sent()).toEqual({
      status: 409,
      body: {
        statusCode: 409,
        code: 'exercise_name_taken',
        message: 'An exercise with this name already exists.',
      },
    });
  });

  it('turns a NotFoundError into a 404 body that carries the error\'s own code, without details', () => {
    const { host, sent } = fakeHost();

    filter.catch(new NotFoundError('exercise_not_found', 'Exercise not found.'), host);

    expect(sent()).toEqual({
      status: 404,
      body: { statusCode: 404, code: 'exercise_not_found', message: 'Exercise not found.' },
    });
  });

  // Nest passes a body-parser failure as a BadRequestException whose cause is the parser's SyntaxError.
  it('turns a malformed JSON body into a 400 bad_request body and does not echo the parser message', () => {
    const { host, sent } = fakeHost();
    const parseError = Object.assign(new SyntaxError('Unexpected token } in JSON at position 9'), {
      type: 'entity.parse.failed',
      status: 400,
    });

    filter.catch(new BadRequestException(parseError.message, { cause: parseError }), host);

    expect(sent()).toEqual({
      status: 400,
      body: { statusCode: 400, code: 'bad_request', message: 'Request body is not valid JSON.' },
    });
  });

  it('does not treat a SyntaxError without the parser tag as malformed JSON', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, sent } = fakeHost();

    filter.catch(new SyntaxError('some other failure'), host);

    expect(sent().status).toBe(500);
  });

  it('maps an HTTP exception to its status and a code derived from it', () => {
    const { host, sent } = fakeHost();

    filter.catch(new NotFoundException('Cannot GET /nowhere'), host);

    expect(sent()).toEqual({
      status: 404,
      body: { statusCode: 404, code: 'not_found', message: 'Cannot GET /nowhere' },
    });
  });

  // Regression: a 503 from /health was answered with 500 because every 5xx was mapped to internal_error.
  it('keeps the status of a 503 and does not send its body', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, sent } = fakeHost();

    filter.catch(new ServiceUnavailableException({ status: 'error', database: 'down' }), host);

    expect(sent()).toEqual({
      status: 503,
      body: { statusCode: 503, code: 'service_unavailable', message: 'Service Unavailable' },
    });
  });

  it('returns a generic 500 for an unknown error and does not leak its message', () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, sent } = fakeHost();

    filter.catch(new Error('password authentication failed for user "gym" at 10.0.0.5'), host);

    const { status, body } = sent();
    expect(status).toBe(500);
    expect(body).toEqual({
      statusCode: 500,
      code: 'internal_error',
      message: 'An unexpected error occurred.',
    });
    expect(JSON.stringify(body)).not.toContain('password');
    expect(logError).toHaveBeenCalledWith(expect.stringContaining('password authentication failed'));
  });
});
