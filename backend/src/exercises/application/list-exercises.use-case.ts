import { Inject, Injectable } from '@nestjs/common';
import type { Exercise } from '../domain/exercise';
import { EXERCISE_REPOSITORY, type ExerciseRepository } from './exercise-repository';

@Injectable()
export class ListExercisesUseCase {
  constructor(@Inject(EXERCISE_REPOSITORY) private readonly repository: ExerciseRepository) {}

  execute(): Promise<Exercise[]> {
    return this.repository.findAll();
  }
}
