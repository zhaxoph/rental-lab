import { defineConfig } from '@playwright/test';
import type { PlaycastOptions } from '@zhaxoph/playcast/test';
import type { PlaycastReporterOptions } from '@zhaxoph/playcast/reporter';

const language = process.env.PLAYCAST_LANG ?? 'en';
const mode = process.env.PLAYCAST_MODE ?? 'on';
const failureDemo = process.env.RENTAL_LAB_FAULT === 'discount';
if (process.env.RENTAL_LAB_FAULT && !failureDemo) {
  throw new Error('Unknown Rental Lab fault. Use npm run demo:failure for the pricing regression.');
}
if (language !== 'en' && language !== 'es') {
  throw new Error('PLAYCAST_LANG must be en or es.');
}
if (mode !== 'on' && mode !== 'off' && mode !== 'retain-on-failure') {
  throw new Error('PLAYCAST_MODE must be on, off or retain-on-failure.');
}

export default defineConfig<PlaycastOptions>({
  testDir: './tests',
  outputDir: failureDemo ? 'test-results/playwright-failure' : 'test-results/playwright',
  fullyParallel: true,
  workers: 3,
  forbidOnly: true,
  retries: 0,
  reporter: [
    ['list'],
    ['@zhaxoph/playcast/reporter', {
      project: 'Rental Lab',
      outputFile: failureDemo ? 'playcast-report/failure.html' : 'playcast-report/index.html',
      // This isolated lab uses only invented records. Do not copy these settings to real sessions.
      source: true,
      network: 'body',
      includeTrace: 'on-failure',
      performanceFile: failureDemo ? undefined : process.env.PLAYCAST_K6_SUMMARY,
    } satisfies PlaycastReporterOptions],
    ['html', { open: 'never', outputFolder: failureDemo ? 'playwright-report-failure' : 'playwright-report' }],
  ],
  use: {
    trace: 'on', // The reporter reads HTTP evidence for API tests as well.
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
        playcast: { language, mode, network: 'body' },
      },
    },
  ],
});
