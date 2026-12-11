import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

// Integration tests use the real PostgreSQL test database (gym_tracker_test).
// They run one file at a time so the database is never used by two test files concurrently.
export default defineConfig({
  plugins: [
    swc.vite({
      module: { type: 'es6' },
      jsc: {
        target: 'es2023',
        keepClassNames: true,
        parser: { syntax: 'typescript', decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.integration.spec.ts'],
    exclude: ['node_modules/**', 'dist/**'],
    fileParallelism: false,
  },
});
