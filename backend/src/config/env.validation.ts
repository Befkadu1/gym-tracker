export const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];

/** The typed, validated configuration the rest of the application uses. */
export interface AppEnv {
  NODE_ENV: NodeEnvironment;
  PORT: number;
  DB_HOST: string;
  DB_PORT: number;
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;
}

/** Thrown when one or more environment variables are missing or invalid. */
export class EnvValidationError extends Error {
  constructor(public readonly problems: readonly string[]) {
    super(`Invalid environment configuration:\n  - ${problems.join('\n  - ')}`);
    this.name = 'EnvValidationError';
  }
}

type RawEnv = Record<string, unknown>;

/**
 * Validates raw environment variables and returns a typed AppEnv.
 * Collects every problem before throwing, so the developer fixes them all in one go.
 */
export function validateEnv(raw: RawEnv): AppEnv {
  const problems: string[] = [];

  const config: AppEnv = {
    NODE_ENV: readNodeEnv(raw, problems),
    PORT: readPort(raw, 'PORT', 3000, problems),
    // Defaults to localhost, which suits local development. Set it explicitly in other environments.
    DB_HOST: readOptionalString(raw, 'DB_HOST', '127.0.0.1'),
    DB_PORT: readPort(raw, 'DB_PORT', 5432, problems),
    DB_NAME: readRequiredString(raw, 'DB_NAME', problems),
    DB_USER: readRequiredString(raw, 'DB_USER', problems),
    DB_PASSWORD: readRequiredString(raw, 'DB_PASSWORD', problems),
  };

  if (problems.length > 0) {
    throw new EnvValidationError(problems);
  }
  return config;
}

/** Returns the trimmed value, or the fallback when the variable is absent or blank. */
function readOptionalString(raw: RawEnv, key: string, fallback: string): string {
  const value = raw[key];
  if (typeof value === 'string' && value.trim() !== '') {
    return value.trim();
  }
  return fallback;
}

/**
 * Returns the trimmed value. When it is missing, records a problem and returns ''.
 * The empty string is a placeholder: the caller always throws once problems exist,
 * so it never reaches the rest of the app.
 */
function readRequiredString(raw: RawEnv, key: string, problems: string[]): string {
  const value = raw[key];
  if (typeof value === 'string' && value.trim() !== '') {
    return value.trim();
  }
  problems.push(`${key} is required`);
  return '';
}

/** Accepts plain decimal digits only, so values like "0x50" or "1e3" are rejected. */
function readPort(raw: RawEnv, key: string, fallback: number, problems: string[]): number {
  const text = readOptionalString(raw, key, String(fallback));
  const port = Number(text);
  if (/^\d+$/.test(text) && port >= 1 && port <= 65535) {
    return port;
  }
  problems.push(`${key} must be a whole number from 1 to 65535 (got "${text}")`);
  return fallback;
}

/** NODE_ENV is required, so a deployment never silently runs in development mode. */
function readNodeEnv(raw: RawEnv, problems: string[]): NodeEnvironment {
  const text = readRequiredString(raw, 'NODE_ENV', problems);
  if (isNodeEnvironment(text)) {
    return text;
  }
  if (text !== '') {
    problems.push(`NODE_ENV must be one of: ${NODE_ENVIRONMENTS.join(', ')} (got "${text}")`);
  }
  return 'development';
}

function isNodeEnvironment(value: string): value is NodeEnvironment {
  return (NODE_ENVIRONMENTS as readonly string[]).includes(value);
}
