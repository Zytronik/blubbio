import { defineConfig } from 'tsup';

export default defineConfig([
  { entry: ['src/main.ts'], format: ['esm'], external: ['electron'] },
  { entry: ['src/preload.ts'], format: ['cjs'], external: ['electron'] },
]);
