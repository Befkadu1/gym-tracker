import type { RunnableMigration } from 'umzug';
import type { QueryInterface } from 'sequelize';
import * as createExercises from './20261211100000-create-exercises';
import * as createWorkouts from './20261214100000-create-workouts';

/**
 * Every migration, in the order it must run. Listed by hand: nothing is discovered from the file system,
 * so a file that is not added here never runs.
 */
export const migrations: RunnableMigration<QueryInterface>[] = [
  {
    name: '20261211100000-create-exercises',
    up: ({ context }) => createExercises.up(context),
    down: ({ context }) => createExercises.down(context),
  },
  {
    name: '20261214100000-create-workouts',
    up: ({ context }) => createWorkouts.up(context),
    down: ({ context }) => createWorkouts.down(context),
  },
];
