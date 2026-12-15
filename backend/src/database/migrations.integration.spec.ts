import { INestApplication } from '@nestjs/common';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertTestDatabase, createTestApp, migrateUp } from '../testing/integration-database';
import { createMigrator } from './umzug.factory';

async function exercisesTableExists(sequelize: Sequelize): Promise<boolean> {
  const [row] = await sequelize.query<{ exists: boolean }>(
    "SELECT to_regclass('public.exercises') IS NOT NULL AS exists",
    { type: QueryTypes.SELECT },
  );
  return row.exists;
}

describe('exercises migration (test database only)', () => {
  let app: INestApplication;
  let sequelize: Sequelize;

  beforeAll(async () => {
    app = await createTestApp();
    sequelize = app.get(Sequelize);
    await migrateUp(sequelize);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('creates the table on up, removes it on down, and creates it again on up', async () => {
    // Checked again here, right before the destructive step. The migration itself never checks.
    assertTestDatabase(sequelize.getDatabaseName());
    const migrator = createMigrator(sequelize);

    // Reverts every migration, not just the last one. The exercises table is the first migration, so
    // it can only be removed by reverting all of them. up() below restores them all again.
    await migrator.down({ to: 0 });
    expect(await exercisesTableExists(sequelize)).toBe(false);

    await migrator.up();
    expect(await exercisesTableExists(sequelize)).toBe(true);
  });

  it('records the migration in SequelizeMeta', async () => {
    const rows = await sequelize.query<{ name: string }>('SELECT name FROM "SequelizeMeta" ORDER BY name', {
      type: QueryTypes.SELECT,
    });

    expect(rows.map((row) => row.name)).toContain('20261211100000-create-exercises');
  });
});
