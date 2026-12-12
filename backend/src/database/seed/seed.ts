import { Sequelize } from 'sequelize';
import { EnvValidationError, validateEnv } from '../../config/env.validation';
import { buildSequelizeOptions } from '../database.config';
import { loadDotEnv } from '../load-dot-env';
import { EXERCISE_SEED } from './exercise-seed-data';
import { seedExercises } from './seed-exercises';

/** Runs the seed against the database in .env. Run the migrations first: `npm run migrate && npm run seed`. */
async function run(): Promise<void> {
  loadDotEnv();
  const env = validateEnv(process.env);
  const sequelize = new Sequelize(buildSequelizeOptions(env));
  try {
    const inserted = await seedExercises(sequelize);
    console.log(
      `Exercise seed: ${inserted} inserted, ${EXERCISE_SEED.length - inserted} already present.`,
    );
  } finally {
    // Close the connection on success and on failure, so the process can exit.
    await sequelize.close();
  }
}

run().catch((error: unknown) => {
  // Configuration mistakes are printed without a stack. Anything else keeps the stack.
  if (error instanceof EnvValidationError) {
    console.error(error.message);
  } else {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  }
  process.exitCode = 1;
});
