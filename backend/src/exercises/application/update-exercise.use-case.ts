import { Inject, Injectable } from '@nestjs/common';
import type { Exercise, ExerciseFields } from '../domain/exercise';
import { ExerciseNotFoundError } from '../domain/exercise-not-found.error';
import { EXERCISE_REPOSITORY, type ExerciseRepository } from './exercise-repository';

@Injectable()
export class UpdateExerciseUseCase {
  constructor(@Inject(EXERCISE_REPOSITORY) private readonly repository: ExerciseRepository) {}

  /** The repository returns null for an unknown id. The use case turns that into the domain error. */
  async execute(id: string, input: ExerciseFields): Promise<Exercise> {
    const exercise = await this.repository.update(id, input);
    if (exercise === null) {
      throw new ExerciseNotFoundError();
    }
    return exercise;
  }
}
