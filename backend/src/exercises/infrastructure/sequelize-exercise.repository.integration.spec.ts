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

  describe('findById', () => {
    it('returns the exercise for an existing id', async () => {
      const created = await repository.create({ name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: null });

      await expect(repository.findById(created.id)).resolves.toEqual(created);
    });

    it('returns null, not an error, when no row has the id', async () => {
      await expect(repository.findById('9b2e7c1a-4d3f-4e8a-9c6b-1f2e3d4c5b6a')).resolves.toBeNull();
    });
  });

  describe('update', () => {
    it('replaces the fields, keeps created_at and moves updated_at forward', async () => {
      const created = await repository.create({ name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: 'Old' });
      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await repository.update(created.id, {
        name: 'Seated row',
        muscleGroup: 'Back',
        equipment: 'Machine',
        description: null,
      });

      expect(updated).toMatchObject({ id: created.id, name: 'Seated row', equipment: 'Machine', description: null });
      expect(updated?.createdAt).toEqual(created.createdAt);
      expect(updated?.updatedAt.getTime()).toBeGreaterThan(created.updatedAt.getTime());
    });

    it('returns null, not an error, when no row has the id', async () => {
      await expect(
        repository.update('9b2e7c1a-4d3f-4e8a-9c6b-1f2e3d4c5b6a', {
          name: 'Row',
          muscleGroup: 'Back',
          equipment: 'Cable',
          description: null,
        }),
      ).resolves.toBeNull();
    });

    it('lets only one of two concurrent renames to the same name succeed, and stores that name once', async () => {
      const row = await repository.create({ name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: null });
      const lunge = await repository.create({ name: 'Lunge', muscleGroup: 'Quadriceps', equipment: 'Dumbbell', description: null });
      const fields = { name: 'Shared name', muscleGroup: 'Back', equipment: 'Cable', description: null } as const;

      const results = await Promise.allSettled([
        repository.update(row.id, fields),
        repository.update(lunge.id, fields),
      ]);

      const fulfilled = results.filter((result) => result.status === 'fulfilled');
      const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0]?.reason).toBeInstanceOf(ExerciseNameTakenError);

      const named = (await repository.findAll()).filter((exercise) => exercise.name === 'Shared name');
      expect(named).toHaveLength(1);
    });

    it('lets a row keep its own name with different letter case', async () => {
      const created = await repository.create({ name: 'row', muscleGroup: 'Back', equipment: 'Cable', description: null });

      const updated = await repository.update(created.id, {
        name: 'ROW',
        muscleGroup: 'Back',
        equipment: 'Cable',
        description: null,
      });

      expect(updated?.name).toBe('ROW');
    });

    it('throws ExerciseNameTakenError when the unique index refuses the name, and leaves the row unchanged', async () => {
      await repository.create({ name: 'Squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null });
      const lunge = await repository.create({ name: 'Lunge', muscleGroup: 'Quadriceps', equipment: 'Dumbbell', description: null });

      await expect(
        repository.update(lunge.id, { name: 'SQUAT', muscleGroup: 'Quadriceps', equipment: 'Dumbbell', description: null }),
      ).rejects.toBeInstanceOf(ExerciseNameTakenError);

      await expect(repository.findById(lunge.id)).resolves.toEqual(lunge);
    });
  });

  describe('delete', () => {
    it('removes the row', async () => {
      const created = await repository.create({ name: 'Dip', muscleGroup: 'Triceps', equipment: 'Bodyweight', description: null });

      await repository.delete(created.id);

      await expect(repository.findById(created.id)).resolves.toBeNull();
    });

    it('returns false, not an error, when no row has the id', async () => {
      await expect(repository.delete('9b2e7c1a-4d3f-4e8a-9c6b-1f2e3d4c5b6a')).resolves.toBe(false);
    });

    it('returns true when the row was deleted', async () => {
      const created = await repository.create({ name: 'Dip', muscleGroup: 'Triceps', equipment: 'Bodyweight', description: null });

      await expect(repository.delete(created.id)).resolves.toBe(true);
    });
  });
});
