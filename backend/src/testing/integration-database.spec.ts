import { describe, expect, it } from 'vitest';
import { assertTestDatabase } from './integration-database';

// The guard decides whether integration tests may run at all, so its behaviour is tested without a database.
describe('assertTestDatabase', () => {
  it('accepts a database whose name ends in _test', () => {
    expect(() => assertTestDatabase('gym_tracker_test')).not.toThrow();
  });

  it('refuses the development database', () => {
    expect(() => assertTestDatabase('gym_tracker')).toThrow('Refusing to run integration tests');
  });

  it('refuses when no database name is set', () => {
    expect(() => assertTestDatabase(undefined)).toThrow('Refusing to run integration tests');
  });
});
