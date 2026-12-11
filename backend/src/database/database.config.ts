import type { SequelizeModuleOptions } from '@nestjs/sequelize';
import type { AppEnv } from '../config/env.validation';

export type DatabaseEnv = Pick<AppEnv, 'DB_HOST' | 'DB_PORT' | 'DB_NAME' | 'DB_USER' | 'DB_PASSWORD'>;

/** Maps validated environment values to Sequelize options. Pure, so it needs no database to test. */
export function buildSequelizeOptions(env: DatabaseEnv): SequelizeModuleOptions {
  return {
    dialect: 'postgres',
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    // Give up on getting a connection after 3 seconds (Sequelize's default is 60), so
    // /health reports "down" quickly instead of hanging behind a load balancer probe.
    pool: { acquire: 3000 },
    // Schema changes happen only through migrations, never through sync().
    autoLoadModels: false,
    synchronize: false,
    logging: false,
  };
}
