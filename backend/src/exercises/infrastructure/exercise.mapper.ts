import type { Exercise } from '../domain/exercise';
import type { ExerciseModel } from './exercise.model';

/** The fields the mapper reads. Typed structurally so unit tests can pass plain objects. */
export type ExerciseRecord = Pick<
  ExerciseModel,
  'id' | 'name' | 'muscleGroup' | 'equipment' | 'description' | 'createdAt' | 'updatedAt'
>;

/**
 * Converts a database row into the domain Exercise. Copying field by field, rather than returning
 * the model instance, keeps Sequelize internals out of the rest of the application.
 */
export function toDomainExercise(record: ExerciseRecord): Exercise {
  return {
    id: record.id,
    name: record.name,
    muscleGroup: record.muscleGroup,
    equipment: record.equipment,
    description: record.description,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
