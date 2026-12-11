import { Inject, Injectable } from '@nestjs/common';
import type { Exercise, NewExercise } from '../domain/exercise';
import { EXERCISE_REPOSITORY, type ExerciseRepository } from './exercise-repository';

@Injectable()
export class CreateExerciseUseCase {
  constructor(@Inject(EXERCISE_REPOSITORY) private readonly repository: ExerciseRepository) {}

  execute(input: NewExercise): Promise<Exercise> {
    return this.repository.create(input);
  }
}
