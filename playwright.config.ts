import { defineConfig } from '@playwright/test';
import type { PlaycastOptions } from '@zhaxoph/playcast/test';

const language = process.env.PLAYCAST_LANG ?? 'en';
const mode = process.env.PLAYCAST_MODE ?? 'on';
if (language !== 'en' && language !== 'es') {
  throw new Error('PLAYCAST_LANG must be en or es.');
}
if (mode !== 'on' && mode !== 'off' && mode !== 'retain-on-failure') {
  throw new Error('PLAYCAST_MODE must be on, off or retain-on-failure.');
}

export default defineConfig<PlaycastOptions>({
  testDir: './tests',
  outputDir: 'test-results/playwright',
  fullyParallel: true,
  workers: 3,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off', // Playcast attaches the annotated video directly.
    playcast: false,
  },
  projects: [
    { name: 'api', testMatch: '**/*.api.spec.ts' },
    {
      name: 'ui',
      testMatch: '**/*.ui.spec.ts',
      use: {
        browserName: 'chromium',
        channel: process.env.PW_CHANNEL || undefined,
        playcast: { language, mode },
      },
    },
  ],
});
