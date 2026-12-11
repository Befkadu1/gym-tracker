import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { Logger } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { HealthService } from './health.service';

function createService(authenticate: Mock): HealthService {
  // Only authenticate() is used, so the fake exposes just that method.
  const sequelize = { authenticate } as unknown as Sequelize;
  return new HealthService(sequelize);
}

describe('HealthService', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports up when the database check succeeds', async () => {
    const service = createService(vi.fn().mockResolvedValue(undefined));

    await expect(service.checkDatabase()).resolves.toBe('up');
  });

  it('reports down when the database check fails', async () => {
    const service = createService(vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED')));

    await expect(service.checkDatabase()).resolves.toBe('down');
  });

  it('logs only the error class name, never the connection details in the message', async () => {
    const driverError = new Error('password authentication failed for user "gym" at 127.0.0.1:5432');
    driverError.name = 'SequelizeConnectionError';
    const service = createService(vi.fn().mockRejectedValue(driverError));

    await service.checkDatabase();

    expect(Logger.prototype.error).toHaveBeenCalledWith('Database check failed: SequelizeConnectionError');
    const logged = vi.mocked(Logger.prototype.error).mock.calls.flat().join(' ');
    expect(logged).not.toMatch(/gym|127\.0\.0\.1|password/);
  });
});
