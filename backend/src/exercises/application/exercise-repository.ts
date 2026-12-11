import type { Exercise, NewExercise } from '../domain/exercise';

/** Injection token. Nest resolves the repository by this symbol, so use cases never import the Sequelize class. */
export const EXERCISE_REPOSITORY = Symbol('ExerciseRepository');

/**
 * Persistence port for exercises. Implementations live in infrastructure/.
 * Implementations must throw ExerciseNameTakenError when the name is already used, ignoring case.
 */
export interface ExerciseRepository {
  create(exercise: NewExercise): Promise<Exercise>;
  /** Returns every exercise ordered by lower(name), then id. */
  findAll(): Promise<Exercise[]>;
}
