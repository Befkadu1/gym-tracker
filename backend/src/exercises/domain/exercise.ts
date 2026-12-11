import type { Equipment } from './equipment';
import type { MuscleGroup } from './muscle-group';

/** A catalogue exercise as the application sees it. It has no knowledge of Sequelize. */
export interface Exercise {
  readonly id: string;
  readonly name: string;
  readonly muscleGroup: MuscleGroup;
  readonly equipment: Equipment;
  readonly description: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** What a caller provides to create an exercise. The id and timestamps are assigned by the database. */
export type ExerciseFields = Pick<Exercise, 'name' | 'muscleGroup' | 'equipment' | 'description'>;
