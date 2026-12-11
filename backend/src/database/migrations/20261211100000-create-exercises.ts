import type { QueryInterface } from 'sequelize';

// The CHECK values are written out here on purpose. A migration describes the schema as it was
// when it ran. If the application lists change later, a new migration must change the constraint.
const MUSCLE_GROUP_VALUES = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Core',
  'Full body',
];

const EQUIPMENT_VALUES = [
  'Bodyweight',
  'Barbell',
  'Dumbbell',
  'Kettlebell',
  'Machine',
  'Cable',
  'Resistance band',
  'Bench',
  'Pull-up bar',
  'Other',
];

/** Single quotes around each value, escaped for SQL. Values here are plain words, so this is enough. */
function sqlList(values: readonly string[]): string {
  return values.map((value) => `'${value.replace(/'/g, "''")}'`).join(', ');
}

/**
 * Both steps run in one transaction. PostgreSQL runs DDL in transactions too, so if the index cannot be
 * created the table is rolled back as well, and a re-run does not meet a half-made table.
 */
export async function up(queryInterface: QueryInterface): Promise<void> {
  const sequelize = queryInterface.sequelize;

  await sequelize.transaction(async (transaction) => {
    await sequelize.query(
      `
    CREATE TABLE exercises (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name varchar(100) NOT NULL CHECK (btrim(name) <> ''),
      muscle_group varchar(32) NOT NULL CHECK (muscle_group IN (${sqlList(MUSCLE_GROUP_VALUES)})),
      equipment varchar(32) NOT NULL CHECK (equipment IN (${sqlList(EQUIPMENT_VALUES)})),
      description varchar(1000) NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `,
      { transaction },
    );

    // Names are unique regardless of letter case. Enforced by the database, not by a check-then-insert query.
    await sequelize.query('CREATE UNIQUE INDEX exercises_name_lower_key ON exercises (lower(name))', { transaction });
  });
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  const sequelize = queryInterface.sequelize;

  // Dropping the table also drops its index and constraints. The transaction keeps the drop all-or-nothing.
  await sequelize.transaction(async (transaction) => {
    await sequelize.query('DROP TABLE exercises', { transaction });
  });
}
