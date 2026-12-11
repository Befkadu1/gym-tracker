import { INestApplication } from '@nestjs/common';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EQUIPMENT } from '../exercises/domain/equipment';
import { MUSCLE_GROUPS } from '../exercises/domain/muscle-group';
import { createTestApp, migrateUp, resetExercises } from '../testing/integration-database';

/** Inserts a row with raw SQL, so the database's own constraints are what is tested. */
async function insertRaw(sequelize: Sequelize, name: string, muscleGroup: string, equipment: string): Promise<void> {
  await sequelize.query(
    'INSERT INTO exercises (name, muscle_group, equipment) VALUES (:name, :muscleGroup, :equipment)',
    { replacements: { name, muscleGroup, equipment } },
  );
}

/** Pulls every quoted value out of a CHECK definition that mentions the given column. */
async function checkValuesFor(sequelize: Sequelize, column: string): Promise<string[]> {
  const rows = await sequelize.query<{ definition: string }>(
    `SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint
      WHERE conrelid = 'exercises'::regclass AND contype = 'c'`,
    { type: QueryTypes.SELECT },
  );
  const definition = rows.map((row) => row.definition).find((text) => text.includes(column));
  if (definition === undefined) {
    throw new Error(`No CHECK constraint mentions ${column}`);
  }
  return [...definition.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

describe('exercises table constraints (test database)', () => {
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

  it('unique index rejects a name that differs only by letter case', async () => {
    await insertRaw(sequelize, 'Squat', 'Quadriceps', 'Barbell');

    await expect(insertRaw(sequelize, 'SQUAT', 'Quadriceps', 'Barbell')).rejects.toThrow();
  });

  it('CHECK rejects a muscle group that is not in the approved list', async () => {
    await expect(insertRaw(sequelize, 'Lunge', 'Legs', 'Bodyweight')).rejects.toThrow();
  });

  it('CHECK rejects an equipment type that is not in the approved list', async () => {
    await expect(insertRaw(sequelize, 'Lunge', 'Quadriceps', 'Treadmill')).rejects.toThrow();
  });

  it('CHECK rejects a name made only of spaces', async () => {
    await expect(insertRaw(sequelize, '   ', 'Quadriceps', 'Bodyweight')).rejects.toThrow();
  });

  it('the TypeScript lists match the database CHECK values exactly', async () => {
    const muscleGroups = await checkValuesFor(sequelize, 'muscle_group');
    const equipment = await checkValuesFor(sequelize, 'equipment');

    expect([...muscleGroups].sort()).toEqual([...MUSCLE_GROUPS].sort());
    expect([...equipment].sort()).toEqual([...EQUIPMENT].sort());
  });
});
