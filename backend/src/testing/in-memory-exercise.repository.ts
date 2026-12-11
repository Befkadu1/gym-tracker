import { randomUUID } from 'node:crypto';
import type { ExerciseRepository } from '../exercises/application/exercise-repository';
import type { Exercise, ExerciseFields } from '../exercises/domain/exercise';
import { ExerciseNameTakenError } from '../exercises/domain/exercise-name-taken.error';

/**
 * Keeps exercises in memory for unit tests. It follows the port's contract: the name check
 * ignores case and throws the same domain error as the real repository.
 */
export class InMemoryExerciseRepository implements ExerciseRepository {
  private readonly rows: Exercise[] = [];

  async create(input: ExerciseFields): Promise<Exercise> {
    this.assertNameFree(input.name);
    const now = new Date();
    const exercise: Exercise = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
    this.rows.push(exercise);
    return exercise;
  }

  async findAll(): Promise<Exercise[]> {
    return [...this.rows];
  }

  async findById(id: string): Promise<Exercise | null> {
    return this.rows.find((row) => row.id === id) ?? null;
  }

  async update(id: string, input: ExerciseFields): Promise<Exercise | null> {
    const index = this.indexOf(id);
    if (index === -1) {
      return null;
    }
    this.assertNameFree(input.name, id);
    const current = this.rows[index];
    const updated: Exercise = { ...input, id, createdAt: current.createdAt, updatedAt: new Date() };
    this.rows[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.indexOf(id);
    if (index === -1) {
      return false;
    }
    this.rows.splice(index, 1);
    return true;
  }

  /** Test-only helper: seeds a row without going through the use case. */
  seed(exercise: Exercise): void {
    this.rows.push(exercise);
  }

  /** Returns the position of the row, or -1 when no row has the id. */
  private indexOf(id: string): number {
    return this.rows.findIndex((row) => row.id === id);
  }

  /** Throws when another row, not the one being updated, already uses the name ignoring case. */
  private assertNameFree(name: string, ownId?: string): void {
    const lowerName = name.toLowerCase();
    const taken = this.rows.some((row) => row.id !== ownId && row.name.toLowerCase() === lowerName);
    if (taken) {
      throw new ExerciseNameTakenError();
    }
  }
}
