import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  type HttpStatus,
} from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import { ConflictError } from './errors/conflict.error';
import { NotFoundError } from './errors/not-found.error';
import { ValidationFailedException } from './validation-failed.exception';

/** The one error shape every response uses. details appears only for validation_failed. */
export interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: readonly { field: string; message: string }[];
}

/** The part of the Express response this filter uses. Keeping it structural avoids Express typings. */
interface JsonResponse {
  status(code: number): { json(body: ErrorBody): void };
}

const INTERNAL_ERROR: ErrorBody = {
  statusCode: 500,
  code: 'internal_error',
  message: 'An unexpected error occurred.',
};

/**
 * Maps every error to the common error body. Domain errors get their own status and code.
 * Unknown errors become a generic 500 and are logged with their stack, but never sent to the client.
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<JsonResponse>();
    const body = this.toErrorBody(exception);
    response.status(body.statusCode).json(body);
  }

  private toErrorBody(exception: unknown): ErrorBody {
    if (exception instanceof ValidationFailedException) {
      return {
        statusCode: 400,
        code: 'validation_failed',
        message: 'Request validation failed.',
        details: exception.details,
      };
    }
    if (exception instanceof ConflictError) {
      return { statusCode: 409, code: exception.code, message: exception.message };
    }
    if (exception instanceof NotFoundError) {
      return { statusCode: 404, code: exception.code, message: exception.message };
    }
    if (isMalformedJson(exception)) {
      return { statusCode: 400, code: 'bad_request', message: 'Request body is not valid JSON.' };
    }
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }
    this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    return INTERNAL_ERROR;
  }

  private fromHttpException(exception: HttpException): ErrorBody {
    const statusCode = exception.getStatus();
    if (statusCode >= 500) {
      // Keep the status (a 503 must stay 503), but send only the status text. The exception's body
      // may hold internal detail, so it is never sent.
      this.logger.error(exception.stack ?? exception.message);
      return { statusCode, code: toCode(statusCode), message: STATUS_CODES[statusCode] ?? 'Server error' };
    }
    return {
      statusCode,
      code: toCode(statusCode),
      message: exception.message,
    };
  }
}

/**
 * Nest wraps a body-parser failure in a BadRequestException and keeps the parser's SyntaxError as its cause.
 * body-parser tags that error 'entity.parse.failed'. Checking the tag keeps other SyntaxErrors out.
 */
function isMalformedJson(exception: unknown): boolean {
  if (!(exception instanceof HttpException) || !(exception.cause instanceof SyntaxError)) {
    return false;
  }
  return 'type' in exception.cause && exception.cause.type === 'entity.parse.failed';
}

/** "Not Found" becomes "not_found". Node's status texts are stable, so the codes are too. */
function toCode(statusCode: HttpStatus | number): string {
  const text = STATUS_CODES[statusCode] ?? 'Error';
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_');
}
