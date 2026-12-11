import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { UniqueConstraintError, col, fn } from 'sequelize';
import type { ExerciseRepository } from '../application/exercise-repository';
import type { Exercise, ExerciseFields } from '../domain/exercise';
import { ExerciseNameTakenError } from '../domain/exercise-name-taken.error';
import { ExerciseModel } from './exercise.model';
import { toDomainExercise } from './exercise.mapper';

@Injectable()
export class SequelizeExerciseRepository implements ExerciseRepository {
  constructor(@InjectModel(ExerciseModel) private readonly exercises: typeof ExerciseModel) {}

  /**
   * The unique index on lower(name) is the only check for duplicates. There is no check-then-insert
   * query, so two concurrent requests cannot both succeed. The database error becomes a domain error here.
   */
  async create(input: ExerciseFields): Promise<Exercise> {
    try {
      const row = await this.exercises.create({ ...input });
      return toDomainExercise(row);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ExerciseNameTakenError();
      }
      throw error;
    }
  }

  async findAll(): Promise<Exercise[]> {
    const rows = await this.exercises.findAll({
      order: [
        [fn('lower', col('name')), 'ASC'],
        ['id', 'ASC'],
      ],
    });
    return rows.map(toDomainExercise);
  }

  async findById(id: string): Promise<Exercise | null> {
    const row = await this.exercises.findByPk(id);
    return row ? toDomainExercise(row) : null;
  }

  /**
   * The unique index is checked by the database during the UPDATE, the same as on create, so a rename
   * to a name used by another row fails here. Sequelize sets updated_at on every UPDATE.
   * returning: true gives back the changed row in the same round trip.
   */
  async update(id: string, input: ExerciseFields): Promise<Exercise | null> {
    try {
      const [affected, rows] = await this.exercises.update(
        { ...input },
        { where: { id }, returning: true },
      );
      return affected === 0 ? null : toDomainExercise(rows[0]);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ExerciseNameTakenError();
      }
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.exercises.destroy({ where: { id } });
    return deleted > 0;
  }
}
