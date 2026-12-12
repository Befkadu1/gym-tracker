import { join } from 'node:path';

/**
 * Loads the same .env file that ConfigModule reads, so the database CLIs and the app use one configuration.
 * Variables that are already set in the environment keep their value.
 * This file compiles to dist/database, so three levels up is the repository root.
 */
export function loadDotEnv(): void {
  try {
    process.loadEnvFile(join(__dirname, '..', '..', '..', '.env'));
  } catch (error) {
    // A missing .env is fine when the variables come from the real environment.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }
}
