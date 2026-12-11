import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { UniqueConstraintError, col, fn } from 'sequelize';
import type { ExerciseRepository } from '../application/exercise-repository';
import type { Exercise, NewExercise } from '../domain/exercise';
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
  async create(input: NewExercise): Promise<Exercise> {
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
}
