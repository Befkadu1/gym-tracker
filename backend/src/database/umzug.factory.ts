import type { QueryInterface, Sequelize } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import { migrations } from './migrations';

/** Umzug records the applied migrations in this table. */
export const MIGRATIONS_TABLE = 'SequelizeMeta';

/**
 * Builds the migrator for a connection. Used by the CLI and by the integration tests,
 * so both run exactly the same migrations.
 */
export function createMigrator(sequelize: Sequelize): Umzug<QueryInterface> {
  return new Umzug({
    migrations,
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize, tableName: MIGRATIONS_TABLE }),
    logger: console,
  });
}
