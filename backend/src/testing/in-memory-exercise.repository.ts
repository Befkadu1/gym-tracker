import { randomUUID } from 'node:crypto';
import type { ExerciseRepository } from '../exercises/application/exercise-repository';
import type { Exercise, NewExercise } from '../exercises/domain/exercise';
import { ExerciseNameTakenError } from '../exercises/domain/exercise-name-taken.error';

/**
 * Keeps exercises in memory for unit tests. It follows the port's contract: the name check
 * ignores case and throws the same domain error as the real repository.
 */
export class InMemoryExerciseRepository implements ExerciseRepository {
  private readonly rows: Exercise[] = [];

  async create(input: NewExercise): Promise<Exercise> {
    const lowerName = input.name.toLowerCase();
    if (this.rows.some((row) => row.name.toLowerCase() === lowerName)) {
      throw new ExerciseNameTakenError();
    }
    const now = new Date();
    const exercise: Exercise = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
    this.rows.push(exercise);
    return exercise;
  }

  async findAll(): Promise<Exercise[]> {
    return [...this.rows];
  }

  /** Test-only helper: seeds a row without going through the use case. */
  seed(exercise: Exercise): void {
    this.rows.push(exercise);
  }
}
