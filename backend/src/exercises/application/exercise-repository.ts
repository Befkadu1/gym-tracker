import type { Exercise, ExerciseFields } from '../domain/exercise';

/** Injection token. Nest resolves the repository by this symbol, so use cases never import the Sequelize class. */
export const EXERCISE_REPOSITORY = Symbol('ExerciseRepository');

/**
 * Persistence port for exercises. Implementations live in infrastructure/.
 * Implementations must throw ExerciseNameTakenError when the name is already used, ignoring case.
 * A missing id is not an error at this level: update returns null and delete returns false. The use cases
 * decide that a missing id is a not-found error.
 */
export interface ExerciseRepository {
  create(exercise: ExerciseFields): Promise<Exercise>;
  /** Returns every exercise ordered by lower(name), then id. */
  findAll(): Promise<Exercise[]>;
  /** Returns the exercise, or null when no row has the id. */
  findById(id: string): Promise<Exercise | null>;
  /** Replaces every editable field and sets updated_at to now. Returns the updated exercise, or null when no row has the id. */
  update(id: string, exercise: ExerciseFields): Promise<Exercise | null>;
  /** Hard-deletes the row. Returns true when a row was deleted, false when no row has the id. */
  delete(id: string): Promise<boolean>;
}
