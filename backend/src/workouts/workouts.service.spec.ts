import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkoutModel } from './workouts.model';
import type { Workout } from './workouts.types';
import { WorkoutsService } from './workouts.service';

/** Hand-written stand-in for the Sequelize model. No database is involved. */
function createModelStub() {
  return {
    create: vi.fn(),
    findAll: vi.fn(),
  };
}

const ID = '3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11';

function row(overrides: Partial<Workout> = {}): Workout {
  return {
    id: ID,
    performedOn: '2026-12-10',
    name: null,
    notes: null,
    createdAt: new Date('2026-12-10T18:00:00Z'),
    updatedAt: new Date('2026-12-10T18:00:00Z'),
    ...overrides,
  };
}

describe('WorkoutsService', () => {
  let model: ReturnType<typeof createModelStub>;
  let service: WorkoutsService;

  beforeEach(() => {
    model = createModelStub();
    service = new WorkoutsService(model as unknown as typeof WorkoutModel);
  });

  describe('create', () => {
    it('saves the fields and returns the created row', async () => {
      const created = row({ name: 'Push Day', notes: 'Felt strong' });
      model.create.mockResolvedValue(created);

      const result = await service.create({ performedOn: '2026-12-10', name: 'Push Day', notes: 'Felt strong' });

      expect(model.create).toHaveBeenCalledWith({ performedOn: '2026-12-10', name: 'Push Day', notes: 'Felt strong' });
      expect(result).toBe(created);
    });
  });

  describe('list', () => {
    it('orders by performedOn, then createdAt, then id, all descending', async () => {
      model.findAll.mockResolvedValue([]);

      await service.list();

      expect(model.findAll).toHaveBeenCalledWith({
        order: [
          ['performedOn', 'DESC'],
          ['createdAt', 'DESC'],
          ['id', 'DESC'],
        ],
      });
    });

    it('returns the rows the model gives back, unchanged', async () => {
      const rows = [row({ performedOn: '2026-12-12' }), row({ performedOn: '2026-12-10' })];
      model.findAll.mockResolvedValue(rows);

      expect(await service.list()).toBe(rows);
    });
  });
});
