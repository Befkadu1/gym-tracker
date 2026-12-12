import { INestApplication } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, migrateUp, resetExercises } from '../testing/integration-database';
import { ExerciseNameTakenError, ExerciseNotFoundError } from './exercise.errors';
import { ExercisesService } from './exercises.service';

/** A well-formed UUID that no test inserts. */
const UNKNOWN_ID = '9b2e7c1a-4d3f-4e8a-9c6b-1f2e3d4c5b6a';

describe('ExercisesService (test database)', () => {
  let app: INestApplication;
  let sequelize: Sequelize;
  let service: ExercisesService;

  beforeAll(async () => {
    app = await createTestApp();
    sequelize = app.get(Sequelize);
    service = app.get(ExercisesService);
    await migrateUp(sequelize);
  });

  beforeEach(async () => {
    await resetExercises(sequelize);
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('create', () => {
    it('creates a row with database-generated id and timestamps', async () => {
      const created = await service.create({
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
      const created = await service.create({
        name: 'Plank',
        muscleGroup: 'Core',
        equipment: 'Bodyweight',
        description: 'Hold a straight line.',
      });

      expect(created.description).toBe('Hold a straight line.');
    });

    it('throws ExerciseNameTakenError for a name that differs only by letter case', async () => {
      await service.create({ name: 'Squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null });

      await expect(
        service.create({ name: 'squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null }),
      ).rejects.toBeInstanceOf(ExerciseNameTakenError);
    });
  });

  describe('list', () => {
    it('returns an empty list when there are no exercises', async () => {
      await expect(service.list()).resolves.toEqual([]);
    });

    it('lists exercises ordered by lower(name), ignoring letter case', async () => {
      for (const name of ['zercher squat', 'Arm curl', 'bench press']) {
        await service.create({ name, muscleGroup: 'Biceps', equipment: 'Other', description: null });
      }

      const names = (await service.list()).map((exercise) => exercise.name);

      expect(names).toEqual(['Arm curl', 'bench press', 'zercher squat']);
    });
  });

  describe('get', () => {
    it('returns the exercise for an existing id', async () => {
      const created = await service.create({ name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: null });

      await expect(service.get(created.id)).resolves.toMatchObject({
        id: created.id,
        name: 'Row',
        updatedAt: created.updatedAt,
      });
    });

    it('throws ExerciseNotFoundError when no row has the id', async () => {
      await expect(service.get(UNKNOWN_ID)).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });
  });

  describe('update', () => {
    it('replaces the fields, keeps created_at and moves updated_at forward', async () => {
      const created = await service.create({ name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: 'Old' });
      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await service.update(created.id, {
        name: 'Seated row',
        muscleGroup: 'Back',
        equipment: 'Machine',
        description: null,
      });

      expect(updated).toMatchObject({ id: created.id, name: 'Seated row', equipment: 'Machine', description: null });
      expect(updated.createdAt).toEqual(created.createdAt);
      expect(updated.updatedAt.getTime()).toBeGreaterThan(created.updatedAt.getTime());
    });

    it('throws ExerciseNotFoundError when no row has the id', async () => {
      await expect(
        service.update(UNKNOWN_ID, { name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: null }),
      ).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });

    it('lets only one of two concurrent renames to the same name succeed, and stores that name once', async () => {
      const row = await service.create({ name: 'Row', muscleGroup: 'Back', equipment: 'Cable', description: null });
      const lunge = await service.create({ name: 'Lunge', muscleGroup: 'Quadriceps', equipment: 'Dumbbell', description: null });
      const fields = { name: 'Shared name', muscleGroup: 'Back', equipment: 'Cable', description: null } as const;

      const results = await Promise.allSettled([service.update(row.id, fields), service.update(lunge.id, fields)]);

      const fulfilled = results.filter((result) => result.status === 'fulfilled');
      const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0]?.reason).toBeInstanceOf(ExerciseNameTakenError);

      const named = (await service.list()).filter((exercise) => exercise.name === 'Shared name');
      expect(named).toHaveLength(1);
    });

    it('lets a row keep its own name with different letter case', async () => {
      const created = await service.create({ name: 'row', muscleGroup: 'Back', equipment: 'Cable', description: null });

      const updated = await service.update(created.id, {
        name: 'ROW',
        muscleGroup: 'Back',
        equipment: 'Cable',
        description: null,
      });

      expect(updated.name).toBe('ROW');
    });

    it('throws ExerciseNameTakenError when the unique index refuses the name, and leaves the row unchanged', async () => {
      await service.create({ name: 'Squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null });
      const lunge = await service.create({ name: 'Lunge', muscleGroup: 'Quadriceps', equipment: 'Dumbbell', description: null });

      await expect(
        service.update(lunge.id, { name: 'SQUAT', muscleGroup: 'Quadriceps', equipment: 'Dumbbell', description: null }),
      ).rejects.toBeInstanceOf(ExerciseNameTakenError);

      await expect(service.get(lunge.id)).resolves.toMatchObject({
        name: 'Lunge',
        updatedAt: lunge.updatedAt,
      });
    });
  });

  describe('delete', () => {
    it('removes the row', async () => {
      const created = await service.create({ name: 'Dip', muscleGroup: 'Triceps', equipment: 'Bodyweight', description: null });

      await service.delete(created.id);

      await expect(service.get(created.id)).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });

    it('resolves without a value when the row was deleted', async () => {
      const created = await service.create({ name: 'Dip', muscleGroup: 'Triceps', equipment: 'Bodyweight', description: null });

      await expect(service.delete(created.id)).resolves.toBeUndefined();
    });

    it('throws ExerciseNotFoundError when no row has the id', async () => {
      await expect(service.delete(UNKNOWN_ID)).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });
  });
});
