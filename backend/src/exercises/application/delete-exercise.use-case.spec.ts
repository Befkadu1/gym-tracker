import { describe, expect, it } from 'vitest';
import { InMemoryExerciseRepository } from '../../testing/in-memory-exercise.repository';
import { ExerciseNotFoundError } from '../domain/exercise-not-found.error';
import { CreateExerciseUseCase } from './create-exercise.use-case';
import { DeleteExerciseUseCase } from './delete-exercise.use-case';
import { GetExerciseUseCase } from './get-exercise.use-case';

describe('DeleteExerciseUseCase', () => {
  it('removes the exercise so that it can no longer be read', async () => {
    const repository = new InMemoryExerciseRepository();
    const created = await new CreateExerciseUseCase(repository).execute({
      name: 'Bench press',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
      description: null,
    });

    await new DeleteExerciseUseCase(repository).execute(created.id);

    await expect(new GetExerciseUseCase(repository).execute(created.id)).rejects.toBeInstanceOf(
      ExerciseNotFoundError,
    );
  });

  it('throws ExerciseNotFoundError when no exercise has the id', async () => {
    const useCase = new DeleteExerciseUseCase(new InMemoryExerciseRepository());

    await expect(useCase.execute('3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11')).rejects.toBeInstanceOf(
      ExerciseNotFoundError,
    );
  });
});
