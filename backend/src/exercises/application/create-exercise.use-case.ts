import { Inject, Injectable } from '@nestjs/common';
import type { Exercise, ExerciseFields } from '../domain/exercise';
import { EXERCISE_REPOSITORY, type ExerciseRepository } from './exercise-repository';

@Injectable()
export class CreateExerciseUseCase {
  constructor(@Inject(EXERCISE_REPOSITORY) private readonly repository: ExerciseRepository) {}

  execute(input: ExerciseFields): Promise<Exercise> {
    return this.repository.create(input);
  }
}
