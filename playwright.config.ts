import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 3,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testMatch: '**/*.api.spec.ts' },
    {
      name: 'ui',
      testMatch: '**/*.ui.spec.ts',
      use: { browserName: 'chromium', channel: process.env.PW_CHANNEL || undefined },
    },
  ],
});
