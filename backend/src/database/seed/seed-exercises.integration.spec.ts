import { INestApplication } from '@nestjs/common';
import { QueryTypes, UniqueConstraintError } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { ExerciseFields } from '../../exercises/exercise.types';
import { createTestApp, migrateUp, resetExercises } from '../../testing/integration-database';
import { EXERCISE_SEED } from './exercise-seed-data';
import { seedExercises } from './seed-exercises';

interface ExerciseRow {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Every row with all columns, ordered by id so snapshots compare stably. */
async function allRows(sequelize: Sequelize): Promise<ExerciseRow[]> {
  return sequelize.query<ExerciseRow>(
    `SELECT id, name, muscle_group AS "muscleGroup", equipment, description,
            created_at AS "createdAt", updated_at AS "updatedAt"
       FROM exercises ORDER BY id`,
    { type: QueryTypes.SELECT },
  );
}

/** Inserts one row with raw SQL, so the test controls the exact values. */
async function insertRaw(sequelize: Sequelize, name: string, muscleGroup: string, equipment: string): Promise<void> {
  await sequelize.query('INSERT INTO exercises (name, muscle_group, equipment) VALUES ($name, $muscleGroup, $equipment)', {
    bind: { name, muscleGroup, equipment },
  });
}

/** Sorts by name, so the seed list and the database rows can be compared in the same order. */
function byName<T extends { name: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name));
}

describe('exercise seed (test database)', () => {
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

  it('first run inserts every seed exercise with the seeded values', async () => {
    const inserted = await seedExercises(sequelize);

    expect(inserted).toBe(EXERCISE_SEED.length);
    const rows = await allRows(sequelize);
    expect(rows).toHaveLength(EXERCISE_SEED.length);
    const stored = byName(rows).map(({ name, muscleGroup, equipment, description }) => ({
      name,
      muscleGroup,
      equipment,
      description,
    }));
    expect(stored).toEqual(byName(EXERCISE_SEED));
  });

  it('second run inserts nothing and leaves every row unchanged', async () => {
    await seedExercises(sequelize);
    const before = await allRows(sequelize);

    const inserted = await seedExercises(sequelize);

    expect(inserted).toBe(0);
    expect(await allRows(sequelize)).toEqual(before);
  });

  it('leaves an existing row with the same name in different letter case completely unchanged', async () => {
    await insertRaw(sequelize, 'BENCH PRESS', 'Shoulders', 'Cable');
    const existingBefore = (await allRows(sequelize)).find((row) => row.name === 'BENCH PRESS');

    const inserted = await seedExercises(sequelize);

    expect(inserted).toBe(EXERCISE_SEED.length - 1);
    const existingAfter = (await allRows(sequelize)).find((row) => row.name === 'BENCH PRESS');
    expect(existingBefore).toBeDefined();
    expect(existingAfter).toEqual(existingBefore);
  });

  it('does not overwrite a seeded row that the user has since changed', async () => {
    await seedExercises(sequelize);
    await sequelize.query("UPDATE exercises SET equipment = 'Cable', description = 'My notes' WHERE name = 'Dumbbell fly'");
    const before = await allRows(sequelize);

    const inserted = await seedExercises(sequelize);

    expect(inserted).toBe(0);
    expect(await allRows(sequelize)).toEqual(before);
    const edited = (await allRows(sequelize)).find((row) => row.name === 'Dumbbell fly');
    expect(edited).toMatchObject({ equipment: 'Cable', description: 'My notes' });
  });

  describe('unexpected database errors are surfaced', () => {
    it('rejects a row that violates a CHECK constraint, and inserts nothing from the batch', async () => {
      const valid: ExerciseFields = { name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell', description: null };
      // Deliberately bypasses the compile-time type to send bad data that only the database can reject.
      const invalid = { name: 'Lunge', muscleGroup: 'Legs', equipment: 'Bodyweight', description: null } as unknown as ExerciseFields;

      await expect(seedExercises(sequelize, [valid, invalid])).rejects.toThrow();

      expect(await allRows(sequelize)).toHaveLength(0);
    });

    it('rejects a unique violation on another index, which the name conflict target does not cover', async () => {
      // A temporary test-only unique index on equipment. The seed must not ignore a clash on it.
      await insertRaw(sequelize, 'Existing barbell lift', 'Back', 'Barbell');
      await sequelize.query('CREATE UNIQUE INDEX exercises_equipment_test_key ON exercises (equipment)');
      try {
        const entry: ExerciseFields = { name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell', description: null };

        await expect(seedExercises(sequelize, [entry])).rejects.toBeInstanceOf(UniqueConstraintError);
      } finally {
        await sequelize.query('DROP INDEX exercises_equipment_test_key');
      }

      const rows = await allRows(sequelize);
      expect(rows.map((row) => row.name)).toEqual(['Existing barbell lift']);
    });
  });
});
