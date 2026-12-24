import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // Keep resource use low during development.
    pool: 'threads',
    maxWorkers: 2,
    fileParallelism: true,
    // The tests are pure functions, so files can share a worker and its loaded modules.
    isolate: false,
    // The generator tests check hundreds of exercises each. A busy machine should not make them fail.
    testTimeout: 20_000,
  },
});
