import { INestApplication } from '@nestjs/common';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, migrateUp } from '../testing/integration-database';

interface ColumnRow {
  column_name: string;
  data_type: string;
  is_nullable: 'YES' | 'NO';
  character_maximum_length: number | null;
}

/** Reads the real column definitions from the database catalogue, so the test checks what was created. */
async function readColumns(sequelize: Sequelize): Promise<Record<string, ColumnRow>> {
  const rows = await sequelize.query<ColumnRow>(
    `SELECT column_name, data_type, is_nullable, character_maximum_length
       FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'workouts'`,
    { type: QueryTypes.SELECT },
  );
  return Object.fromEntries(rows.map((row) => [row.column_name, row]));
}

describe('workouts table (test database)', () => {
  let app: INestApplication;
  let sequelize: Sequelize;

  beforeAll(async () => {
    app = await createTestApp();
    sequelize = app.get(Sequelize);
    await migrateUp(sequelize);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('has exactly the approved columns, with no description', async () => {
    const columns = await readColumns(sequelize);

    expect(Object.keys(columns).sort()).toEqual(['created_at', 'id', 'name', 'notes', 'performed_on', 'updated_at']);
  });

  it('stores name as an optional varchar limited to 100 characters', async () => {
    const column = (await readColumns(sequelize)).name;

    expect(column).toMatchObject({ data_type: 'character varying', is_nullable: 'YES', character_maximum_length: 100 });
  });

  it('rejects a name made only of spaces, even when written as raw SQL', async () => {
    await expect(
      sequelize.query("INSERT INTO workouts (performed_on, name) VALUES ('2026-01-01', '   ')"),
    ).rejects.toThrow();
  });

  // The same whitespace that the DTO trims (JavaScript trim()). Passed as a parameter, so the characters arrive unchanged.
  it.each([
    ['a tab', '\t'],
    ['a newline', '\n'],
    ['a non-breaking space', ' '],
    ['a byte order mark', '﻿'],
    ['an ideographic space', '　'],
    ['a mix of whitespace', ' \t\n  '],
  ])('rejects a name that is only %s, even when written as raw SQL', async (_label, name) => {
    await expect(
      sequelize.query("INSERT INTO workouts (performed_on, name) VALUES ('2026-01-01', :name)", {
        replacements: { name },
      }),
    ).rejects.toThrow();
  });

  it('accepts a name with letters around whitespace', async () => {
    await sequelize.query("INSERT INTO workouts (performed_on, name) VALUES ('2026-01-01', :name)", {
      replacements: { name: ' Push ' },
    });
    await sequelize.query("DELETE FROM workouts WHERE name = :name", { replacements: { name: ' Push ' } });
  });

  it('stores performed_on as a calendar date that is required', async () => {
    const column = (await readColumns(sequelize)).performed_on;

    expect(column).toMatchObject({ data_type: 'date', is_nullable: 'NO' });
  });

  it('stores notes as an optional varchar limited to 1,000 characters', async () => {
    const column = (await readColumns(sequelize)).notes;

    expect(column).toMatchObject({ data_type: 'character varying', is_nullable: 'YES', character_maximum_length: 1000 });
  });

  it('has an index that matches the list order', async () => {
    const [row] = await sequelize.query<{ indexdef: string }>(
      `SELECT indexdef FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = 'workouts_list_order_idx'`,
      { type: QueryTypes.SELECT },
    );

    expect(row).toBeDefined();
    expect(row.indexdef).toContain('(performed_on DESC, created_at DESC)');
  });

  it('rejects a performed_on that is not a real date, even when written as raw SQL', async () => {
    await expect(
      sequelize.query("INSERT INTO workouts (performed_on) VALUES ('2026-02-30')"),
    ).rejects.toThrow();
  });

  it('rejects notes longer than 1,000 characters, even when written as raw SQL', async () => {
    await expect(
      sequelize.query("INSERT INTO workouts (performed_on, notes) VALUES ('2026-01-01', :notes)", {
        replacements: { notes: 'a'.repeat(1001) },
      }),
    ).rejects.toThrow();
  });
});
