import { describe, expect, it } from 'vitest';
import { InMemoryExerciseRepository } from '../../testing/in-memory-exercise.repository';
import { ExerciseNotFoundError } from '../domain/exercise-not-found.error';
import { GetExerciseUseCase } from './get-exercise.use-case';

const ID = '3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11';

describe('GetExerciseUseCase', () => {
  it('returns the exercise with the given id', async () => {
    const repository = new InMemoryExerciseRepository();
    repository.seed({
      id: ID,
      name: 'Bench press',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
      description: null,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    });

    const exercise = await new GetExerciseUseCase(repository).execute(ID);

    expect(exercise).toMatchObject({ id: ID, name: 'Bench press' });
  });

  it('throws ExerciseNotFoundError when no exercise has the id', async () => {
    const useCase = new GetExerciseUseCase(new InMemoryExerciseRepository());

    await expect(useCase.execute(ID)).rejects.toBeInstanceOf(ExerciseNotFoundError);
  });
});
