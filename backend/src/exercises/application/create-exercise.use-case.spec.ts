import { describe, expect, it } from 'vitest';
import { ExerciseNameTakenError } from '../domain/exercise-name-taken.error';
import { InMemoryExerciseRepository } from '../../testing/in-memory-exercise.repository';
import { CreateExerciseUseCase } from './create-exercise.use-case';

describe('CreateExerciseUseCase', () => {
  it('returns the created exercise with an id and timestamps', async () => {
    const useCase = new CreateExerciseUseCase(new InMemoryExerciseRepository());

    const exercise = await useCase.execute({
      name: 'Bench press',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
      description: null,
    });

    expect(exercise).toMatchObject({
      name: 'Bench press',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
      description: null,
    });
    expect(exercise.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(exercise.createdAt).toBeInstanceOf(Date);
    expect(exercise.updatedAt).toBeInstanceOf(Date);
  });

  it('gives the domain error when the name differs only by letter case', async () => {
    const useCase = new CreateExerciseUseCase(new InMemoryExerciseRepository());
    await useCase.execute({ name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell', description: null });

    await expect(
      useCase.execute({ name: 'BENCH PRESS', muscleGroup: 'Chest', equipment: 'Barbell', description: null }),
    ).rejects.toBeInstanceOf(ExerciseNameTakenError);
  });
});
