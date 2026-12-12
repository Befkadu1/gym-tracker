import { Sequelize } from 'sequelize';
import { EnvValidationError, validateEnv } from '../config/env.validation';
import { buildSequelizeOptions } from './database.config';
import { loadDotEnv } from './load-dot-env';
import { createMigrator } from './umzug.factory';

type Command = 'up' | 'down';

function parseCommand(argument: string | undefined): Command {
  if (argument === 'up' || argument === 'down') {
    return argument;
  }
  throw new Error('Usage: node dist/database/migrate.js <up|down>');
}

async function run(): Promise<void> {
  // Parsed here, not at module load, so a bad argument reaches the catch below and prints the usage message.
  const command = parseCommand(process.argv[2]);
  loadDotEnv();
  const env = validateEnv(process.env);
  const sequelize = new Sequelize(buildSequelizeOptions(env));
  try {
    const migrator = createMigrator(sequelize);
    if (command === 'up') {
      await migrator.up();
    } else {
      await migrator.down();
    }
  } finally {
    // Close the connection on success and on failure, so the process can exit.
    await sequelize.close();
  }
}

run().catch((error: unknown) => {
  // Configuration and usage mistakes are printed without a stack. Anything else keeps the stack.
  if (error instanceof EnvValidationError || (error instanceof Error && error.message.startsWith('Usage:'))) {
    console.error(error.message);
  } else {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  }
  process.exitCode = 1;
});
