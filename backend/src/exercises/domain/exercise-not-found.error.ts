import { NotFoundError } from '../../common/errors/not-found.error';

/** Thrown when no exercise has the requested id. */
export class ExerciseNotFoundError extends NotFoundError {
  constructor() {
    super('exercise_not_found', 'Exercise not found.');
    this.name = 'ExerciseNotFoundError';
  }
}
