import { INestApplication } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { ExerciseRepository } from '../application/exercise-repository';
import { EXERCISE_REPOSITORY } from '../application/exercise-repository';
import { ExerciseNameTakenError } from '../domain/exercise-name-taken.error';
import { createTestApp, migrateUp, resetExercises } from '../../testing/integration-database';

describe('SequelizeExerciseRepository (test database)', () => {
  let app: INestApplication;
  let sequelize: Sequelize;
  let repository: ExerciseRepository;

  beforeAll(async () => {
    app = await createTestApp();
    sequelize = app.get(Sequelize);
    repository = app.get<ExerciseRepository>(EXERCISE_REPOSITORY);
    await migrateUp(sequelize);
  });

  beforeEach(async () => {
    await resetExercises(sequelize);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('creates a row and returns the domain exercise with database-generated id and timestamps', async () => {
    const created = await repository.create({
      name: 'Bench press',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
      description: null,
    });

    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(created).toMatchObject({ name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell', description: null });
  });

  it('keeps a description that was provided', async () => {
    const created = await repository.create({
      name: 'Plank',
      muscleGroup: 'Core',
      equipment: 'Bodyweight',
      description: 'Hold a straight line.',
    });

    expect(created.description).toBe('Hold a straight line.');
  });

  it('throws ExerciseNameTakenError for a name that differs only by letter case', async () => {
    await repository.create({ name: 'Squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null });

    await expect(
      repository.create({ name: 'squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null }),
    ).rejects.toBeInstanceOf(ExerciseNameTakenError);
  });

  it('returns an empty list when there are no exercises', async () => {
    await expect(repository.findAll()).resolves.toEqual([]);
  });

  it('lists exercises ordered by lower(name), ignoring letter case', async () => {
    for (const name of ['zercher squat', 'Arm curl', 'bench press']) {
      await repository.create({ name, muscleGroup: 'Biceps', equipment: 'Other', description: null });
    }

    const names = (await repository.findAll()).map((exercise) => exercise.name);

    expect(names).toEqual(['Arm curl', 'bench press', 'zercher squat']);
  });
});
