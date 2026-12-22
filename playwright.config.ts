import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  // Software WebGL runs on the CPU, so more pages at once would starve each other.
  workers: 2,
  timeout: 90_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 720 },
    trace: 'off',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'e2e', testMatch: /.*\.e2e\.ts/ },
    {
      name: 'shots',
      testMatch: /.*\.shots\.ts/,
      use: { viewport: { width: 1600, height: 900 } },
    },
    { name: 'bench', testMatch: /.*\.bench\.ts/, use: { viewport: { width: 1920, height: 1080 } } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // A hard kill would leave Vite's lock file behind and make the next run fail to start.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
