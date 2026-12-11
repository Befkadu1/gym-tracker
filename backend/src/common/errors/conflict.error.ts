/**
 * A request clashes with data that already exists. Each feature passes its own machine code, so the
 * common error filter can answer with 409 and that code without knowing anything about the feature.
 */
export class ConflictError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ConflictError';
  }
}
