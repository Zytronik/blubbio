import { defineConfig } from 'tsup';

export default defineConfig((options) => ({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  sourcemap: true,
  // Don't wipe dist on every rebuild in watch mode, or the web app briefly loses it.
  clean: !options.watch,
}));
