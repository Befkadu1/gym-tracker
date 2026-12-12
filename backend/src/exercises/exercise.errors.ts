import { ConflictError } from '../common/errors/conflict.error';
import { NotFoundError } from '../common/errors/not-found.error';

/** Thrown when another exercise already uses the name, ignoring letter case. */
export class ExerciseNameTakenError extends ConflictError {
  constructor() {
    super('exercise_name_taken', 'An exercise with this name already exists.');
    this.name = 'ExerciseNameTakenError';
  }
}

/** Thrown when no exercise has the requested id. */
export class ExerciseNotFoundError extends NotFoundError {
  constructor() {
    super('exercise_not_found', 'Exercise not found.');
    this.name = 'ExerciseNotFoundError';
  }
}
