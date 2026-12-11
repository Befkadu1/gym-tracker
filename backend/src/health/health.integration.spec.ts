import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../testing/integration-database';

// Nothing listens on this port, so the database check must fail.
const UNREACHABLE_PORT = '5999';

describe('GET /health against the real database', () => {
  const envSnapshot = { ...process.env };
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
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
    // The app must still start when the database is down, so /health can report it.
    app = await createTestApp({ dbPort: UNREACHABLE_PORT });
  });

  afterAll(async () => {
    await app?.close();
    process.env = envSnapshot;
  });

  it('returns 503 with the common error body and reveals no connection details', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(503);

    expect(response.body).toEqual({
      statusCode: 503,
      code: 'service_unavailable',
      message: 'Service Unavailable',
    });
    expect(response.text).not.toContain(UNREACHABLE_PORT);
    expect(response.text).not.toMatch(/ECONNREFUSED|password|127\.0\.0\.1/i);
  });
});
