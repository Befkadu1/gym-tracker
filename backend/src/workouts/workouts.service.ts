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

  /** Newest workout first: performedOn descending, then createdAt descending for workouts on the same day. */
  list(): Promise<Workout[]> {
    return this.workouts.findAll({
      order: [
        ['performedOn', 'DESC'],
        ['createdAt', 'DESC'],
      ],
    });
  }
}
