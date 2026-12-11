import { describe, expect, it } from 'vitest';
import { InMemoryExerciseRepository } from '../../testing/in-memory-exercise.repository';
import { ExerciseNameTakenError } from '../domain/exercise-name-taken.error';
import { ExerciseNotFoundError } from '../domain/exercise-not-found.error';
import { CreateExerciseUseCase } from './create-exercise.use-case';
import { UpdateExerciseUseCase } from './update-exercise.use-case';

const benchPress = {
  name: 'Bench press',
  muscleGroup: 'Chest',
  equipment: 'Barbell',
  description: null,
} as const;

describe('UpdateExerciseUseCase', () => {
  it('replaces every field and keeps the id and creation time', async () => {
    const repository = new InMemoryExerciseRepository();
    const created = await new CreateExerciseUseCase(repository).execute(benchPress);

    const updated = await new UpdateExerciseUseCase(repository).execute(created.id, {
      name: 'Incline press',
      muscleGroup: 'Chest',
      equipment: 'Dumbbell',
      description: 'Bench at 30 degrees.',
    });

    expect(updated).toMatchObject({
      id: created.id,
      name: 'Incline press',
      equipment: 'Dumbbell',
      description: 'Bench at 30 degrees.',
    });
    expect(updated.createdAt).toEqual(created.createdAt);
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(created.updatedAt.getTime());
  });

  it('throws ExerciseNotFoundError when no exercise has the id', async () => {
    const useCase = new UpdateExerciseUseCase(new InMemoryExerciseRepository());

    await expect(useCase.execute('3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11', benchPress)).rejects.toBeInstanceOf(
      ExerciseNotFoundError,
    );
  });

  it('throws ExerciseNameTakenError when another exercise has the name, ignoring case', async () => {
    const repository = new InMemoryExerciseRepository();
    const create = new CreateExerciseUseCase(repository);
    await create.execute(benchPress);
    const squat = await create.execute({ ...benchPress, name: 'Back squat', muscleGroup: 'Quadriceps' });

    await expect(
      new UpdateExerciseUseCase(repository).execute(squat.id, { ...benchPress, name: 'BENCH PRESS' }),
    ).rejects.toBeInstanceOf(ExerciseNameTakenError);
  });

  it('allows an exercise to keep its own name with different letter case', async () => {
    const repository = new InMemoryExerciseRepository();
    const created = await new CreateExerciseUseCase(repository).execute(benchPress);

    const updated = await new UpdateExerciseUseCase(repository).execute(created.id, {
      ...benchPress,
      name: 'BENCH PRESS',
    });

    expect(updated.name).toBe('BENCH PRESS');
  });
});
