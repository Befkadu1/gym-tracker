import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

// Unit tests: fast, no database. Integration specs are run by vitest.integration.config.mts.
export default defineConfig({
  plugins: [
    // Vitest uses esbuild by default, which does not emit decorator metadata.
    // NestJS needs that metadata to inject constructor dependencies, so SWC compiles the TypeScript.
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
    include: ['src/**/*.spec.ts'],
    exclude: ['src/**/*.integration.spec.ts', 'node_modules/**', 'dist/**'],
  },
});
