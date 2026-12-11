import { Inject, Injectable } from '@nestjs/common';
import type { Exercise } from '../domain/exercise';
import { ExerciseNotFoundError } from '../domain/exercise-not-found.error';
import { EXERCISE_REPOSITORY, type ExerciseRepository } from './exercise-repository';

@Injectable()
export class GetExerciseUseCase {
  constructor(@Inject(EXERCISE_REPOSITORY) private readonly repository: ExerciseRepository) {}

  /** The repository returns null for an unknown id. The use case turns that into the domain error. */
  async execute(id: string): Promise<Exercise> {
    const exercise = await this.repository.findById(id);
    if (exercise === null) {
      throw new ExerciseNotFoundError();
    }
    return exercise;
  }
}
