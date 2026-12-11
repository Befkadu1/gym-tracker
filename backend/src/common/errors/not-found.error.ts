/**
 * A requested resource does not exist. Each feature passes its own machine code, so the common error
 * filter can answer with 404 and that code without knowing anything about the feature.
 */
export class NotFoundError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'NotFoundError';
  }
}
