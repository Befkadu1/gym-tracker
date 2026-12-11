import { ConflictError } from '../../common/errors/conflict.error';

/** Thrown when another exercise already uses the name, ignoring letter case. */
export class ExerciseNameTakenError extends ConflictError {
  constructor() {
    super('exercise_name_taken', 'An exercise with this name already exists.');
    this.name = 'ExerciseNameTakenError';
  }
}
