import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Sequelize } from 'sequelize-typescript';
import { vi } from 'vitest';
import { configureApp } from '../common/configure-app';
import { createMigrator } from '../database/umzug.factory';

/** The only database that integration tests may use. Never the development database. */
export const TEST_DATABASE = 'gym_tracker_test';

/** Stops the run before any connection is made unless the name is a test database. */
export function assertTestDatabase(name: string | undefined): void {
  if (!name?.endsWith('_test')) {
    throw new Error(`Refusing to run integration tests against database "${name}"`);
  }
}

export interface TestAppOptions {
  /** Replaces DB_PORT, for example with a port where nothing listens. */
  dbPort?: string;
}

/**
 * Builds the real application with the same global pipes and filters as main.ts.
 * Two checks protect the database: the name in the environment is checked after AppModule has loaded its
 * configuration, and the name the connection really uses is checked after compile() and before init().
 * init() is the first point where a query can run, so no query reaches a database before the second check.
 */
export async function createTestApp(options: TestAppOptions = {}): Promise<INestApplication> {
  process.env.DB_NAME = TEST_DATABASE;
  if (options.dbPort !== undefined) {
    process.env.DB_PORT = options.dbPort;
    // AppModule reads the environment only when it is first imported. Reset the module cache so the
    // next import reads the new value.
    vi.resetModules();
  }
  // AppModule reads the environment when it is first imported. Import it after the values are set.
  const { AppModule } = await import('../app.module');
  assertTestDatabase(process.env.DB_NAME);

  // Imported after the reset above, so this is the same Sequelize class that AppModule's providers use.
  const { Sequelize: ConnectedSequelize } = await import('sequelize-typescript');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  assertTestDatabase(moduleRef.get(ConnectedSequelize).getDatabaseName());

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

/** Brings the schema up to date with the real migrations, so tests use the same tables as production. */
export async function migrateUp(sequelize: Sequelize): Promise<void> {
  assertTestDatabase(sequelize.getDatabaseName());
  await createMigrator(sequelize).up();
}

/** Empties the exercises table. Checks the connected database again, so this can never touch another one. */
export async function resetExercises(sequelize: Sequelize): Promise<void> {
  assertTestDatabase(sequelize.getDatabaseName());
  await sequelize.query('TRUNCATE exercises');
}

/** Empties the workouts table. Same safety check as resetExercises. */
export async function resetWorkouts(sequelize: Sequelize): Promise<void> {
  assertTestDatabase(sequelize.getDatabaseName());
  await sequelize.query('TRUNCATE workouts');
}
