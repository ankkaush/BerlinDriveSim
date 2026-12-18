import { defineConfig, devices } from '@playwright/test';

/** Runs against the production build, in the Chrome already installed on the machine. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  // One 3D scene at a time: parallel windows throttle each other's frame rate.
  workers: 1,
  timeout: 120_000,
  reporter: 'list',
  outputDir: 'test-results',
  use: {
    baseURL: 'http://localhost:4173',
    channel: 'chrome',
    actionTimeout: 15_000,
    viewport: devices['Desktop Chrome'].viewport,
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
