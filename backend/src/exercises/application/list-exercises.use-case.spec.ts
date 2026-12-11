import { describe, expect, it } from 'vitest';
import { InMemoryExerciseRepository } from '../../testing/in-memory-exercise.repository';
import { ListExercisesUseCase } from './list-exercises.use-case';

describe('ListExercisesUseCase', () => {
  it('returns an empty list when there are no exercises', async () => {
    const useCase = new ListExercisesUseCase(new InMemoryExerciseRepository());

    await expect(useCase.execute()).resolves.toEqual([]);
  });

  it('returns every exercise the repository holds', async () => {
    const repository = new InMemoryExerciseRepository();
    const now = new Date('2026-12-11T10:00:00Z');
    repository.seed({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Squat',
      muscleGroup: 'Quadriceps',
      equipment: 'Barbell',
      description: null,
      createdAt: now,
      updatedAt: now,
    });

    const items = await new ListExercisesUseCase(repository).execute();

    expect(items.map((item) => item.name)).toEqual(['Squat']);
  });
});
