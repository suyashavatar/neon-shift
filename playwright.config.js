import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: process.env.TEST_PREVIEW ? '**/publishing.spec.js' : ['**/game.spec.js', '**/portal.spec.js', '**/landscape.spec.js'],
  outputDir: process.env.TEST_PREVIEW ? 'test-results/production' : 'test-results/development',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: process.env.TEST_PREVIEW ? 'http://127.0.0.1:4183/arcade/neon-shift/' : 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 1000 },
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    // Separate test mount can coexist with a developer's normal preview.
    command: process.env.TEST_PREVIEW ? 'npm run preview -- --port 4183 --strictPort --base=/arcade/neon-shift/ --bypass-lock' : 'npm run dev -- --port 5173 --strictPort',
    url: process.env.TEST_PREVIEW ? 'http://127.0.0.1:4183/arcade/neon-shift/' : 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.TEST_PREVIEW,
  },
});
