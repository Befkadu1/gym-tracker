import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WorkoutModel } from './workouts.model';
import type { WorkoutFields, Workout } from './workouts.types';

/**
 * Workout use cases. Works with the Sequelize model directly, as the exercises service does.
 * The controller depends on this class, so HTTP code never touches the model.
 */
@Injectable()
export class WorkoutsService {
  constructor(@InjectModel(WorkoutModel) private readonly workouts: typeof WorkoutModel) {}

  create(input: WorkoutFields): Promise<Workout> {
    return this.workouts.create({ ...input });
  }

  /**
   * Newest workout first: performedOn, then createdAt, then id, all descending. id is unique, so it gives a
   * fixed order even when two workouts share both the day and the creation time.
   */
  list(): Promise<Workout[]> {
    return this.workouts.findAll({
      order: [
        ['performedOn', 'DESC'],
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }
}
