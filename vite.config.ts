import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base: the build must run from any folder on any static host.
  base: './',
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
