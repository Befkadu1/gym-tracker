import { INestApplication } from '@nestjs/common';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, migrateUp, resetExercises } from '../../testing/integration-database';

const validExercise = {
  name: 'Bench press',
  muscleGroup: 'Chest',
  equipment: 'Barbell',
};

/** A well-formed UUID that no test inserts, used to check the 404 responses. */
const UNKNOWN_ID = '9b2e7c1a-4d3f-4e8a-9c6b-1f2e3d4c5b6a';

/** The JSON shape every exercise response uses. Dates arrive as ISO strings. */
interface ExerciseBody {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Creates an exercise through POST and returns the response body, so tests start from real API data. */
async function createExercise(app: INestApplication, body: object): Promise<ExerciseBody> {
  const response = await request(app.getHttpServer()).post('/exercises').send(body).expect(201);
  return response.body as ExerciseBody;
}

async function countRows(sequelize: Sequelize): Promise<number> {
  const [row] = await sequelize.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM exercises', {
    type: QueryTypes.SELECT,
  });
  return row.count;
}

describe('exercises API (test database)', () => {
  let app: INestApplication;
  let sequelize: Sequelize;

  beforeAll(async () => {
    app = await createTestApp();
    sequelize = app.get(Sequelize);
    await migrateUp(sequelize);
  });

  beforeEach(async () => {
    await resetExercises(sequelize);
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('POST /exercises', () => {
    it('returns 201 with a Location header and the created exercise', async () => {
      const response = await request(app.getHttpServer()).post('/exercises').send(validExercise).expect(201);

      expect(Object.keys(response.body).sort()).toEqual(
        ['createdAt', 'description', 'equipment', 'id', 'muscleGroup', 'name', 'updatedAt'].sort(),
      );
      expect(response.body).toMatchObject({
        name: 'Bench press',
        muscleGroup: 'Chest',
        equipment: 'Barbell',
        description: null,
      });
      expect(response.headers.location).toBe(`/exercises/${response.body.id}`);
    });

    it('returns 409 exercise_name_taken for a name that differs only by letter case', async () => {
      await request(app.getHttpServer()).post('/exercises').send(validExercise).expect(201);

      const response = await request(app.getHttpServer())
        .post('/exercises')
        .send({ ...validExercise, name: 'BENCH PRESS' })
        .expect(409);

      expect(response.body).toEqual({
        statusCode: 409,
        code: 'exercise_name_taken',
        message: 'An exercise with this name already exists.',
      });
      expect(await countRows(sequelize)).toBe(1);
    });

    it('returns 400 with a detail per invalid field and writes no row', async () => {
      const response = await request(app.getHttpServer())
        .post('/exercises')
        .send({ name: '', muscleGroup: 'Legs', equipment: 'Barbell', description: 'a'.repeat(1001) })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'validation_failed' });
      expect(response.body.details.map((detail: { field: string }) => detail.field).sort()).toEqual([
        'description',
        'muscleGroup',
        'name',
      ]);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 validation_failed for a name that is only spaces and writes no row', async () => {
      const response = await request(app.getHttpServer())
        .post('/exercises')
        .send({ ...validExercise, name: '   ' })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'validation_failed' });
      expect(response.body.details.map((detail: { field: string }) => detail.field)).toEqual(['name']);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 for a name of 101 characters and writes no row', async () => {
      const response = await request(app.getHttpServer())
        .post('/exercises')
        .send({ ...validExercise, name: 'a'.repeat(101) })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'validation_failed' });
      expect(response.body.details).toEqual([{ field: 'name', message: 'name must be between 1 and 100 characters' }]);
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 bad_request with the common body for malformed JSON and writes no row', async () => {
      const response = await request(app.getHttpServer())
        .post('/exercises')
        .set('Content-Type', 'application/json')
        .send('{"name": "Bench press",')
        .expect(400);

      expect(response.body).toEqual({
        statusCode: 400,
        code: 'bad_request',
        message: 'Request body is not valid JSON.',
      });
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 400 and names the field for an unknown property', async () => {
      const response = await request(app.getHttpServer())
        .post('/exercises')
        .send({ ...validExercise, colour: 'red' })
        .expect(400);

      expect(response.body.code).toBe('validation_failed');
      expect(response.body.details.map((detail: { field: string }) => detail.field)).toContain('colour');
      expect(await countRows(sequelize)).toBe(0);
    });
  });

  describe('GET /exercises', () => {
    it('returns an empty items array when there are no exercises', async () => {
      await request(app.getHttpServer()).get('/exercises').expect(200, { items: [] });
    });

    it('returns items ordered by lower(name), with trimmed names and a null description when absent', async () => {
      await request(app.getHttpServer())
        .post('/exercises')
        .send({ ...validExercise, name: '  zercher squat  ' })
        .expect(201);
      await request(app.getHttpServer())
        .post('/exercises')
        .send({ name: 'Arm curl', muscleGroup: 'Biceps', equipment: 'Dumbbell', description: '  Curl slowly.  ' })
        .expect(201);
      await request(app.getHttpServer())
        .post('/exercises')
        .send({ ...validExercise, name: 'bench press', description: '   ' })
        .expect(201);

      const response = await request(app.getHttpServer()).get('/exercises').expect(200);

      expect(response.body.items.map((item: { name: string }) => item.name)).toEqual([
        'Arm curl',
        'bench press',
        'zercher squat',
      ]);
      const armCurl = response.body.items[0];
      expect(armCurl.description).toBe('Curl slowly.');
      expect(response.body.items[1].description).toBeNull();
      expect(response.body.items[2].description).toBeNull();
    });
  });

  describe('GET /exercises/:id', () => {
    it('returns 200 with the same shape that POST returns', async () => {
      const created = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer()).get(`/exercises/${created.id}`).expect(200);

      expect(response.body).toEqual(created);
      expect(Object.keys(response.body).sort()).toEqual(
        ['createdAt', 'description', 'equipment', 'id', 'muscleGroup', 'name', 'updatedAt'].sort(),
      );
    });

    it('returns 404 with the common body and code exercise_not_found for an unknown uuid', async () => {
      const response = await request(app.getHttpServer()).get(`/exercises/${UNKNOWN_ID}`).expect(404);

      expect(response.body).toEqual({
        statusCode: 404,
        code: 'exercise_not_found',
        message: 'Exercise not found.',
      });
    });

    it('returns 400 validation_failed with a detail for the id when it is not a uuid', async () => {
      const response = await request(app.getHttpServer()).get('/exercises/not-a-uuid').expect(400);

      expect(response.body).toEqual({
        statusCode: 400,
        code: 'validation_failed',
        message: 'Request validation failed.',
        details: [{ field: 'id', message: 'id must be a UUID' }],
      });
    });
  });

  describe('PUT /exercises/:id', () => {
    it('replaces every field and returns 200 with the updated exercise', async () => {
      const created = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer())
        .put(`/exercises/${created.id}`)
        .send({ name: 'Incline press', muscleGroup: 'Chest', equipment: 'Dumbbell', description: '  Bench at 30 degrees.  ' })
        .expect(200);

      expect(response.body).toMatchObject({
        id: created.id,
        name: 'Incline press',
        muscleGroup: 'Chest',
        equipment: 'Dumbbell',
        description: 'Bench at 30 degrees.',
        createdAt: created.createdAt,
      });
      await request(app.getHttpServer()).get(`/exercises/${created.id}`).expect(200, response.body);
    });

    it('allows the exercise to keep its own name with different letter case', async () => {
      const created = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer())
        .put(`/exercises/${created.id}`)
        .send({ ...validExercise, name: 'BENCH PRESS' })
        .expect(200);

      expect(response.body.name).toBe('BENCH PRESS');
    });

    it('returns 409 exercise_name_taken for another exercise\'s name and changes nothing', async () => {
      const bench = await createExercise(app, validExercise);
      const squat = await createExercise(app, { ...validExercise, name: 'Back squat', muscleGroup: 'Quadriceps' });

      const response = await request(app.getHttpServer())
        .put(`/exercises/${squat.id}`)
        .send({ ...validExercise, name: 'bench PRESS', description: 'Changed.' })
        .expect(409);

      expect(response.body).toEqual({
        statusCode: 409,
        code: 'exercise_name_taken',
        message: 'An exercise with this name already exists.',
      });
      await request(app.getHttpServer()).get(`/exercises/${squat.id}`).expect(200, squat);
      await request(app.getHttpServer()).get(`/exercises/${bench.id}`).expect(200, bench);
    });

    it('returns 404 exercise_not_found for an unknown uuid and leaves a seeded row with the same name unchanged', async () => {
      const seeded = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer())
        .put(`/exercises/${UNKNOWN_ID}`)
        .send(validExercise)
        .expect(404);

      expect(response.body).toEqual({
        statusCode: 404,
        code: 'exercise_not_found',
        message: 'Exercise not found.',
      });
      const after = await request(app.getHttpServer()).get(`/exercises/${seeded.id}`).expect(200);
      expect(after.body).toMatchObject({ name: seeded.name, updatedAt: seeded.updatedAt });
      expect(await countRows(sequelize)).toBe(1);
    });

    it('returns 400 with a detail per invalid field and changes nothing', async () => {
      const created = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer())
        .put(`/exercises/${created.id}`)
        .send({ name: '', muscleGroup: 'Legs', equipment: 'Barbell', description: 'a'.repeat(1001) })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'validation_failed' });
      expect(response.body.details.map((detail: { field: string }) => detail.field).sort()).toEqual([
        'description',
        'muscleGroup',
        'name',
      ]);
      await request(app.getHttpServer()).get(`/exercises/${created.id}`).expect(200, created);
    });

    it('stores a null description when the body omits description, because PUT replaces every field', async () => {
      const created = await createExercise(app, { ...validExercise, description: 'Flat bench.' });

      const response = await request(app.getHttpServer()).put(`/exercises/${created.id}`).send(validExercise).expect(200);

      expect(response.body.description).toBeNull();
      await request(app.getHttpServer()).get(`/exercises/${created.id}`).expect(200, response.body);
    });

    it('returns 400 validation_failed for an unknown property and changes nothing', async () => {
      const created = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer())
        .put(`/exercises/${created.id}`)
        .send({ ...validExercise, colour: 'red' })
        .expect(400);

      expect(response.body.code).toBe('validation_failed');
      expect(response.body.details.map((detail: { field: string }) => detail.field)).toContain('colour');
      await request(app.getHttpServer()).get(`/exercises/${created.id}`).expect(200, created);
    });

    it('stores a null description when the description is only spaces', async () => {
      const created = await createExercise(app, { ...validExercise, description: 'Old text.' });

      const response = await request(app.getHttpServer())
        .put(`/exercises/${created.id}`)
        .send({ ...validExercise, description: '   ' })
        .expect(200);

      expect(response.body.description).toBeNull();
    });

    it('moves updatedAt forward and keeps createdAt unchanged', async () => {
      const created = await createExercise(app, validExercise);
      // Wait a few milliseconds so the new timestamp is clearly later, not the same millisecond.
      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = await request(app.getHttpServer())
        .put(`/exercises/${created.id}`)
        .send({ ...validExercise, description: 'Flat bench.' })
        .expect(200);

      expect(new Date(response.body.updatedAt).getTime()).toBeGreaterThan(new Date(created.updatedAt).getTime());
      expect(response.body.createdAt).toBe(created.createdAt);
    });

    it('returns 400 for a malformed id and never reaches the database', async () => {
      const response = await request(app.getHttpServer())
        .put('/exercises/not-a-uuid')
        .send(validExercise)
        .expect(400);

      expect(response.body).toMatchObject({
        code: 'validation_failed',
        details: [{ field: 'id', message: 'id must be a UUID' }],
      });
    });
  });

  describe('DELETE /exercises/:id', () => {
    it('returns 204 with an empty body', async () => {
      const created = await createExercise(app, validExercise);

      const response = await request(app.getHttpServer()).delete(`/exercises/${created.id}`).expect(204);

      expect(response.text).toBe('');
      expect(await countRows(sequelize)).toBe(0);
    });

    it('returns 404 exercise_not_found when the exercise is read after it was deleted', async () => {
      const created = await createExercise(app, validExercise);
      await request(app.getHttpServer()).delete(`/exercises/${created.id}`).expect(204);

      await request(app.getHttpServer()).get(`/exercises/${created.id}`).expect(404, {
        statusCode: 404,
        code: 'exercise_not_found',
        message: 'Exercise not found.',
      });
    });

    it('returns 404 exercise_not_found for an unknown uuid', async () => {
      const response = await request(app.getHttpServer()).delete(`/exercises/${UNKNOWN_ID}`).expect(404);

      expect(response.body).toMatchObject({ statusCode: 404, code: 'exercise_not_found' });
    });

    it('returns 400 for a malformed id', async () => {
      const response = await request(app.getHttpServer()).delete('/exercises/not-a-uuid').expect(400);

      expect(response.body).toMatchObject({
        code: 'validation_failed',
        details: [{ field: 'id', message: 'id must be a UUID' }],
      });
    });
  });
});
