import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { UniqueConstraintError, col, fn } from 'sequelize';
import { ExerciseNameTakenError, ExerciseNotFoundError } from './exercise.errors';
import { ExerciseModel } from './exercise.model';
import type { Exercise, ExerciseFields } from './exercise.types';

/**
 * All exercise use cases in one service. It works with the Sequelize model directly. The controller
 * depends on this class, so HTTP code never touches the model.
 *
 * Duplicate names are caught by the unique index on lower(name), not by a check before the write. A check
 * first would let two concurrent requests both pass it. The database error is mapped to ExerciseNameTakenError here.
 */
@Injectable()
export class ExercisesService {
  constructor(@InjectModel(ExerciseModel) private readonly exercises: typeof ExerciseModel) {}

  create(input: ExerciseFields): Promise<Exercise> {
    return this.withNameCheck(() => this.exercises.create({ ...input }));
  }

  /** Returns every exercise ordered by lower(name), then id. */
  list(): Promise<Exercise[]> {
    return this.exercises.findAll({
      order: [
        [fn('lower', col('name')), 'ASC'],
        ['id', 'ASC'],
      ],
    });
  }

  async get(id: string): Promise<Exercise> {
    const exercise = await this.exercises.findByPk(id);
    if (exercise === null) {
      throw new ExerciseNotFoundError();
    }
    return exercise;
  }

  /** Replaces every editable field. The database sets updated_at on the UPDATE, and returning gives back the changed row. */
  async update(id: string, input: ExerciseFields): Promise<Exercise> {
    const [affected, rows] = await this.withNameCheck(() =>
      this.exercises.update({ ...input }, { where: { id }, returning: true }),
    );
    if (affected === 0) {
      throw new ExerciseNotFoundError();
    }
    return rows[0];
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.exercises.destroy({ where: { id } });
    if (deleted === 0) {
      throw new ExerciseNotFoundError();
    }
  }

  /** Runs a write and turns a unique-index violation into ExerciseNameTakenError. Other errors pass through. */
  private async withNameCheck<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ExerciseNameTakenError();
      }
      throw error;
    }
  }
}
