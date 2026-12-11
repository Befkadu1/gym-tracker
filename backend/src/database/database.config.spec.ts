import { describe, expect, it } from 'vitest';
import type { AppEnv } from '../config/env.validation';
import { buildSequelizeOptions } from './database.config';

const env: AppEnv = {
  NODE_ENV: 'test',
  PORT: 3000,
  DB_HOST: 'db.internal',
  DB_PORT: 6543,
  DB_NAME: 'gym_tracker',
  DB_USER: 'gym',
  DB_PASSWORD: 'secret',
};

describe('buildSequelizeOptions', () => {
  it('maps the connection settings from the environment', () => {
    expect(buildSequelizeOptions(env)).toEqual({
      dialect: 'postgres',
      host: 'db.internal',
      port: 6543,
      database: 'gym_tracker',
      username: 'gym',
      password: 'secret',
      pool: { acquire: 3000 },
      autoLoadModels: false,
      synchronize: false,
      logging: false,
    });
  });

  it('never lets Sequelize create or alter tables at startup', () => {
    const options = buildSequelizeOptions(env);

    expect(options.synchronize).toBe(false);
    expect(options.autoLoadModels).toBe(false);
  });
});
