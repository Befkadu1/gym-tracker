import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

const TEST_DATABASE = 'gym_tracker_test';
// Nothing listens on this port, so the database check must fail.
const UNREACHABLE_PORT = '5999';

/** Stops the run before any connection if the database name is not a test database. */
function assertTestDatabase(name: string | undefined): void {
  if (!name?.endsWith('_test')) {
    throw new Error(`Refusing to run integration tests against database "${name}"`);
  }
}

async function createApp(): Promise<INestApplication> {
  // ConfigModule.forRoot reads the environment when app.module is first evaluated. Reload it
  // here, after this test has set its DB_* values, so those values take effect.
  vi.resetModules();
  const { AppModule } = await import('../app.module');
  // ConfigModule has now merged the .env file into process.env. Check the name that will be
  // used, before compile() and before any connection is made.
  assertTestDatabase(process.env.DB_NAME);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return app;
}

describe('GET /health against the real database', () => {
  const envSnapshot = { ...process.env };
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DB_NAME = TEST_DATABASE;
    app = await createApp();
  });

  afterAll(async () => {
    await app?.close();
    process.env = envSnapshot;
  });

  it('returns 200 with the database up', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200, { status: 'ok', database: 'up' });
  });
});

describe('GET /health when the database is unreachable', () => {
  const envSnapshot = { ...process.env };
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DB_NAME = TEST_DATABASE;
    process.env.DB_PORT = UNREACHABLE_PORT;
    // The app must still start when the database is down, so /health can report it.
    app = await createApp();
  });

  afterAll(async () => {
    await app?.close();
    process.env = envSnapshot;
  });

  it('returns 503 with a body that reveals no connection details', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(503);

    expect(response.body).toEqual({ status: 'error', database: 'down' });
    expect(response.text).not.toContain(UNREACHABLE_PORT);
    expect(response.text).not.toMatch(/ECONNREFUSED|password|127\.0\.0\.1/i);
  });
});
