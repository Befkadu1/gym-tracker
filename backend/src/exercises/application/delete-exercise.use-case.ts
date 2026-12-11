import { Inject, Injectable } from '@nestjs/common';
import { ExerciseNotFoundError } from '../domain/exercise-not-found.error';
import { EXERCISE_REPOSITORY, type ExerciseRepository } from './exercise-repository';

@Injectable()
export class DeleteExerciseUseCase {
  constructor(@Inject(EXERCISE_REPOSITORY) private readonly repository: ExerciseRepository) {}

  /** The repository returns false for an unknown id. The use case turns that into the domain error. */
  async execute(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new ExerciseNotFoundError();
    }
  }
}
