import type { QueryInterface } from 'sequelize';

/**
 * Creates the workouts table with every approved column. performed_on is the calendar day of the workout.
 * name is optional. When present it must contain at least one character that is not whitespace. The
 * whitespace set in the CHECK is the same as the one JavaScript's trim() removes, so the DTO and the
 * database agree (see workout-input.dto.ts). notes is optional.
 * The CHECK for "not in the future" is not here: a constraint cannot depend on the current date safely,
 * so the API rejects future dates instead (see workout-date.ts).
 */
export async function up(queryInterface: QueryInterface): Promise<void> {
  const sequelize = queryInterface.sequelize;

  // Both steps run in one transaction, as in the exercises migration.
  await sequelize.transaction(async (transaction) => {
    await sequelize.query(
      `
    CREATE TABLE workouts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      performed_on date NOT NULL,
      name varchar(100) NULL,
      notes varchar(1000) NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT workouts_name_not_blank CHECK (
        name IS NULL OR name ~ '[^\\t\\n\\v\\f\\r \\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]'
      )
    )
  `,
      { transaction },
    );

    // Matches the list order: newest performed_on first, then newest created_at.
    await sequelize.query(
      'CREATE INDEX workouts_list_order_idx ON workouts (performed_on DESC, created_at DESC)',
      { transaction },
    );
  });
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  const sequelize = queryInterface.sequelize;

  // Dropping the table also drops its index and constraints. The transaction keeps the drop all-or-nothing.
  await sequelize.transaction(async (transaction) => {
    await sequelize.query('DROP TABLE workouts', { transaction });
  });
}
