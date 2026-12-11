import { describe, expect, it, vi } from 'vitest';
import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

function createController(status: 'up' | 'down'): HealthController {
  const healthService = { checkDatabase: vi.fn().mockResolvedValue(status) } as unknown as HealthService;
  return new HealthController(healthService);
}

describe('HealthController', () => {
  it('returns ok when the database is up', async () => {
    await expect(createController('up').check()).resolves.toEqual({ status: 'ok', database: 'up' });
  });

  it('throws 503 with exactly the status body when the database is down', async () => {
    const error = await createController('down')
      .check()
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as ServiceUnavailableException).getResponse()).toEqual({
      status: 'error',
      database: 'down',
    });
  });
});
