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
});
