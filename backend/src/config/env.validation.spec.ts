import { describe, expect, it } from 'vitest';
import { EnvValidationError, validateEnv } from './env.validation';

const validEnv = {
  NODE_ENV: 'development',
  PORT: '3000',
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_NAME: 'gym_tracker',
  DB_USER: 'gym',
  DB_PASSWORD: 'secret',
};

/** Runs validateEnv expecting it to fail, and returns the list of problems it reported. */
function problemsOf(raw: Record<string, unknown>): readonly string[] {
  try {
    validateEnv(raw);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.problems;
    }
    throw error;
  }
  throw new Error('Expected validateEnv to fail, but it succeeded');
}

describe('validateEnv', () => {
  it('returns a typed config when every variable is valid', () => {
    expect(validateEnv(validEnv)).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_HOST: 'localhost',
      DB_PORT: 5432,
      DB_NAME: 'gym_tracker',
      DB_USER: 'gym',
      DB_PASSWORD: 'secret',
    });
  });

  it('uses defaults for PORT, DB_HOST and DB_PORT when they are not set', () => {
    const config = validateEnv({
      NODE_ENV: 'test',
      DB_NAME: 'gym_tracker',
      DB_USER: 'gym',
      DB_PASSWORD: 'secret',
    });

    expect(config.PORT).toBe(3000);
    expect(config.DB_HOST).toBe('127.0.0.1');
    expect(config.DB_PORT).toBe(5432);
  });

  it('treats a blank optional value as unset and uses the default', () => {
    const config = validateEnv({ ...validEnv, PORT: '   ' });

    expect(config.PORT).toBe(3000);
  });

  it('reports every missing required variable at once', () => {
    expect(problemsOf({})).toEqual([
      'NODE_ENV is required',
      'DB_NAME is required',
      'DB_USER is required',
      'DB_PASSWORD is required',
    ]);
  });

  it('reports invalid and missing variables together in one error', () => {
    expect(problemsOf({ ...validEnv, DB_NAME: undefined, PORT: 'abc' })).toEqual([
      'PORT must be a whole number from 1 to 65535 (got "abc")',
      'DB_NAME is required',
    ]);
  });

  it('treats blank required values as missing', () => {
    expect(problemsOf({ ...validEnv, DB_PASSWORD: '   ' })).toEqual(['DB_PASSWORD is required']);
  });

  it('requires NODE_ENV instead of silently defaulting it', () => {
    expect(problemsOf({ ...validEnv, NODE_ENV: undefined })).toEqual(['NODE_ENV is required']);
  });

  it('rejects an unknown NODE_ENV value', () => {
    expect(problemsOf({ ...validEnv, NODE_ENV: 'staging' })).toEqual([
      'NODE_ENV must be one of: development, test, production (got "staging")',
    ]);
  });

  it.each(['development', 'test', 'production'])('accepts NODE_ENV "%s"', (nodeEnv) => {
    expect(validateEnv({ ...validEnv, NODE_ENV: nodeEnv }).NODE_ENV).toBe(nodeEnv);
  });

  it.each(['1', '3000', '65535'])('accepts PORT "%s" at the valid boundaries', (port) => {
    expect(validateEnv({ ...validEnv, PORT: port }).PORT).toBe(Number(port));
  });

  it.each(['0', '65536', 'abc', '3000.5', '0x50', '1e3', '-1'])('rejects PORT "%s"', (port) => {
    expect(problemsOf({ ...validEnv, PORT: port })).toEqual([
      `PORT must be a whole number from 1 to 65535 (got "${port}")`,
    ]);
  });

  it('rejects an invalid DB_PORT with its own message', () => {
    expect(problemsOf({ ...validEnv, DB_PORT: 'not-a-port' })).toEqual([
      'DB_PORT must be a whole number from 1 to 65535 (got "not-a-port")',
    ]);
  });
});
