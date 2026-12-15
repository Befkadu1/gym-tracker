import { INestApplication } from '@nestjs/common';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, migrateUp, resetWorkouts } from '../testing/integration-database';
import { todayIsoDate } from './workout-date';

/** The JSON shape every workout response uses. Timestamps arrive as ISO strings. */
interface WorkoutBody {
  id: string;
  performedOn: string;
  name: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Adds one day to a YYYY-MM-DD string, in UTC, so the result does not depend on the machine's time zone. */
function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

async function createWorkout(app: INestApplication, body: object): Promise<WorkoutBody> {
  const response = await request(app.getHttpServer()).post('/workouts').send(body).expect(201);
  return response.body as WorkoutBody;
}

async function countRows(sequelize: Sequelize): Promise<number> {
  const [row] = await sequelize.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM workouts', {
    type: QueryTypes.SELECT,
  });
  return row.count;
}

describe('workouts API (test database)', () => {
  let app: INestApplication;
  let sequelize: Sequelize;

  beforeAll(async () => {
    app = await createTestApp();
    sequelize = app.get(Sequelize);
    await migrateUp(sequelize);
  });

  beforeEach(async () => {
    await resetWorkouts(sequelize);
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('POST /workouts', () => {
    it('returns 201 with the created workout, and the date as YYYY-MM-DD', async () => {
      const response = await request(app.getHttpServer())
        .post('/workouts')
        .send({ performedOn: '2026-12-10', notes: 'Push day' })
        .expect(201);

      expect(Object.keys(response.body).sort()).toEqual(
        ['createdAt', 'id', 'name', 'notes', 'performedOn', 'updatedAt'].sort(),
      );
      expect(response.body).toMatchObject({ performedOn: '2026-12-10', notes: 'Push day' });
    });

    it('stores name and notes as separate fields', async () => {
      const body = await createWorkout(app, { performedOn: '2026-12-10', name: 'Push Day', notes: 'Felt strong' });

      expect(body).toMatchObject({ name: 'Push Day', notes: 'Felt strong' });
    });

    it('stores name and notes as null when they are omitted', async () => {
      const body = await createWorkout(app, { performedOn: '2026-12-10' });

      expect(body.name).toBeNull();
      expect(body.notes).toBeNull();
    });

    it('returns 400 for a name longer than 100 characters and writes nothing', async () => {
      const response = await request(app.getHttpServer())
        .post('/workouts')
        .send({ performedOn: '2026-12-10', name: 'a'.repeat(101) })
        .expect(400);

      expect(response.body.details).toEqual([{ field: 'name', message: 'name must be at most 100 characters' }]);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('accepts today', async () => {
      const today = todayIsoDate();

      const body = await createWorkout(app, { performedOn: today });

      expect(body.performedOn).toBe(today);
    });

    it('accepts a past date, so workouts can be logged after the fact', async () => {
      const body = await createWorkout(app, { performedOn: '2019-03-01' });

      expect(body.performedOn).toBe('2019-03-01');
    });

    it('returns 400 for a future date and writes nothing', async () => {
      const tomorrow = addDays(todayIsoDate(), 1);

      const response = await request(app.getHttpServer())
        .post('/workouts')
        .send({ performedOn: tomorrow })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'validation_failed' });
      expect(response.body.details).toEqual([{ field: 'performedOn', message: 'performedOn cannot be in the future' }]);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 for a date that does not exist, such as 30 February', async () => {
      const response = await request(app.getHttpServer())
        .post('/workouts')
        .send({ performedOn: '2026-02-30' })
        .expect(400);

      expect(response.body.details).toEqual([
        { field: 'performedOn', message: 'performedOn must be a valid calendar date in YYYY-MM-DD format' },
      ]);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 when performedOn is missing', async () => {
      await request(app.getHttpServer()).post('/workouts').send({ notes: 'no date' }).expect(400);

      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 for notes longer than 1,000 characters and writes nothing', async () => {
      const response = await request(app.getHttpServer())
        .post('/workouts')
        .send({ performedOn: '2026-12-10', notes: 'a'.repeat(1001) })
        .expect(400);

      expect(response.body.details).toEqual([{ field: 'notes', message: 'notes must be at most 1000 characters' }]);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('accepts notes of exactly 1,000 characters', async () => {
      const body = await createWorkout(app, { performedOn: '2026-12-10', notes: 'a'.repeat(1000) });

      expect(body.notes).toHaveLength(1000);
    });
  });

  describe('GET /workouts', () => {
    it('returns an empty list when there are no workouts', async () => {
      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body).toEqual({ items: [] });
    });

    it('orders by performedOn descending, so the newest workout comes first', async () => {
      await createWorkout(app, { performedOn: '2026-01-10' });
      await createWorkout(app, { performedOn: '2026-03-02' });
      await createWorkout(app, { performedOn: '2026-02-14' });

      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body.items.map((item: WorkoutBody) => item.performedOn)).toEqual([
        '2026-03-02',
        '2026-02-14',
        '2026-01-10',
      ]);
    });

    it('breaks ties on the same day by createdAt descending, so the last logged comes first', async () => {
      const first = await createWorkout(app, { performedOn: '2026-05-01', notes: 'logged first' });
      const second = await createWorkout(app, { performedOn: '2026-05-01', notes: 'logged second' });

      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body.items.map((item: WorkoutBody) => item.id)).toEqual([second.id, first.id]);
    });

    it('returns the name that POST stored, unchanged', async () => {
      await createWorkout(app, { performedOn: '2026-12-10', name: 'Push Day' });

      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body.items).toMatchObject([{ performedOn: '2026-12-10', name: 'Push Day' }]);
    });

    it('returns null for a workout whose name was blank, because POST stored null', async () => {
      const created = await createWorkout(app, { performedOn: '2026-12-10', name: '   ' });
      expect(created.name).toBeNull();

      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body.items).toMatchObject([{ id: created.id, name: null }]);
    });

    it('returns the name for named workouts and null for unnamed ones in the same list', async () => {
      await createWorkout(app, { performedOn: '2026-05-01' });
      await createWorkout(app, { performedOn: '2026-05-02', name: 'Leg Day' });

      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body.items.map((item: WorkoutBody) => item.name)).toEqual(['Leg Day', null]);
    });

    it('breaks a tie on both day and creation time by id descending', async () => {
      // Same performed_on and created_at, so only the id can decide. The higher id is inserted first, so
      // insertion order does not produce the expected result by accident.
      const createdAt = '2026-05-01T10:00:00Z';
      const lowId = '00000000-0000-4000-8000-000000000001';
      const highId = '00000000-0000-4000-8000-000000000002';
      for (const id of [highId, lowId]) {
        await sequelize.query(
          'INSERT INTO workouts (id, performed_on, created_at, updated_at) VALUES (:id, :performedOn, :createdAt, :createdAt)',
          { replacements: { id, performedOn: '2026-05-01', createdAt } },
        );
      }

      const response = await request(app.getHttpServer()).get('/workouts').expect(200);

      expect(response.body.items.map((item: WorkoutBody) => item.id)).toEqual([highId, lowId]);
    });
  });
});
