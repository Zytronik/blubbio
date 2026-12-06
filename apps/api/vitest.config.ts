import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC compiles the tests as Nest needs them: decorators with their type metadata.
export default defineConfig({
  plugins: [swc.vite()],
  test: {
    include: ['src/**/*.test.ts'],
    testTimeout: 15_000,
  },
});
