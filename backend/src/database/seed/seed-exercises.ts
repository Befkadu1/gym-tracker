import { QueryTypes, type Sequelize } from 'sequelize';
import type { ExerciseFields } from '../../exercises/exercise.types';
import { EXERCISE_SEED } from './exercise-seed-data';

/**
 * Inserts the exercises that are not already in the catalogue and returns how many were inserted.
 * Rows whose name already exists (ignoring case) are left untouched, so running the seed again is safe.
 * The statement is a single INSERT, so it either inserts all new rows or none.
 * It assumes the migrations have already run.
 */
export async function seedExercises(
  sequelize: Sequelize,
  entries: readonly ExerciseFields[] = EXERCISE_SEED,
): Promise<number> {
  if (entries.length === 0) {
    return 0;
  }

  // Each value is a bound parameter ($name0, $muscleGroup0, ...), never text inside the SQL.
  const bind: Record<string, string | null> = {};
  const rows = entries.map((entry, index) => {
    bind[`name${index}`] = entry.name;
    bind[`muscleGroup${index}`] = entry.muscleGroup;
    bind[`equipment${index}`] = entry.equipment;
    bind[`description${index}`] = entry.description;
    return `($name${index}, $muscleGroup${index}, $equipment${index}, $description${index})`;
  });

  // The conflict target must match the unique index from the create-exercises migration exactly:
  //   CREATE UNIQUE INDEX exercises_name_lower_key ON exercises (lower(name))
  // Naming the expression means only a case-insensitive name clash is skipped. Any other unique or
  // CHECK violation still fails the statement. A blanket ON CONFLICT DO NOTHING (Sequelize's
  // ignoreDuplicates) would hide those errors too.
  const sql = `
    INSERT INTO exercises (name, muscle_group, equipment, description)
    VALUES ${rows.join(', ')}
    ON CONFLICT (lower(name)) DO NOTHING
    RETURNING id
  `;

  const inserted = await sequelize.query<{ id: string }>(sql, {
    bind,
    // RETURNING gives one row per inserted exercise, so its length is the count.
    type: QueryTypes.SELECT,
  });
  return inserted.length;
}
