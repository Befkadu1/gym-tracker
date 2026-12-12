import { UniqueConstraintError } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExerciseNameTakenError, ExerciseNotFoundError } from './exercise.errors';
import type { ExerciseModel } from './exercise.model';
import type { Exercise, ExerciseFields } from './exercise.types';
import { ExercisesService } from './exercises.service';

/**
 * Hand-written stand-in for the Sequelize model. Each method is a vi.fn, so a test sets the result it needs
 * and checks the call. No database is involved.
 */
function createModelStub() {
  return {
    create: vi.fn(),
    findAll: vi.fn(),
    findByPk: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  };
}

const FIELDS: ExerciseFields = { name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell', description: null };
const ID = '3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11';

function row(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: ID,
    createdAt: new Date('2026-12-11T10:00:00Z'),
    updatedAt: new Date('2026-12-11T10:00:00Z'),
    ...FIELDS,
    ...overrides,
  };
}

describe('ExercisesService', () => {
  let model: ReturnType<typeof createModelStub>;
  let service: ExercisesService;

  beforeEach(() => {
    model = createModelStub();
    // The stub only implements the methods the service calls, so it is cast to the model type here.
    service = new ExercisesService(model as unknown as typeof ExerciseModel);
  });

  describe('create', () => {
    it('returns the created row', async () => {
      model.create.mockResolvedValue(row());

      await expect(service.create(FIELDS)).resolves.toMatchObject({ id: ID, name: 'Bench press' });
      expect(model.create).toHaveBeenCalledWith(FIELDS);
    });

    it('maps a unique-index violation to ExerciseNameTakenError', async () => {
      model.create.mockRejectedValue(new UniqueConstraintError({ message: 'duplicate key' }));

      await expect(service.create(FIELDS)).rejects.toBeInstanceOf(ExerciseNameTakenError);
    });

    it('passes other errors through unchanged', async () => {
      const failure = new Error('connection lost');
      model.create.mockRejectedValue(failure);

      await expect(service.create(FIELDS)).rejects.toBe(failure);
    });
  });

  describe('get', () => {
    it('returns the row when it exists', async () => {
      model.findByPk.mockResolvedValue(row());

      await expect(service.get(ID)).resolves.toMatchObject({ id: ID });
      expect(model.findByPk).toHaveBeenCalledWith(ID);
    });

    it('throws ExerciseNotFoundError when no row has the id', async () => {
      model.findByPk.mockResolvedValue(null);

      await expect(service.get(ID)).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });
  });

  describe('update', () => {
    it('returns the updated row from the database', async () => {
      model.update.mockResolvedValue([1, [row({ name: 'Incline press' })]]);

      await expect(service.update(ID, { ...FIELDS, name: 'Incline press' })).resolves.toMatchObject({
        name: 'Incline press',
      });
      expect(model.update).toHaveBeenCalledWith(
        { ...FIELDS, name: 'Incline press' },
        { where: { id: ID }, returning: true },
      );
    });

    it('throws ExerciseNotFoundError when no row was updated', async () => {
      model.update.mockResolvedValue([0, []]);

      await expect(service.update(ID, FIELDS)).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });

    it('maps a unique-index violation to ExerciseNameTakenError', async () => {
      model.update.mockRejectedValue(new UniqueConstraintError({ message: 'duplicate key' }));

      await expect(service.update(ID, FIELDS)).rejects.toBeInstanceOf(ExerciseNameTakenError);
    });
  });

  describe('delete', () => {
    it('resolves when one row was deleted', async () => {
      model.destroy.mockResolvedValue(1);

      await expect(service.delete(ID)).resolves.toBeUndefined();
      expect(model.destroy).toHaveBeenCalledWith({ where: { id: ID } });
    });

    it('throws ExerciseNotFoundError when no row was deleted', async () => {
      model.destroy.mockResolvedValue(0);

      await expect(service.delete(ID)).rejects.toBeInstanceOf(ExerciseNotFoundError);
    });
  });
});
