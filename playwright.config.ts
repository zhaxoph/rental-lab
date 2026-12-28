import { defineConfig } from '@playwright/test';
import type { PlaycastReporterOptions } from '@zhaxoph/playcast/reporter';

const language = process.env.PLAYCAST_LANG ?? 'en';
const mode = process.env.PLAYCAST_MODE ?? 'on';
const failureDemo = process.env.RENTAL_LAB_FAULT === 'discount';
const shareDemo = process.env.PLAYCAST_SHARE_DEMO === '1';
if (process.env.RENTAL_LAB_FAULT && !failureDemo) {
  throw new Error('Unknown Rental Lab fault. Use npm run demo:failure for the pricing regression.');
}
if (language !== 'en' && language !== 'es') {
  throw new Error('PLAYCAST_LANG must be en or es.');
}
if (mode !== 'on' && mode !== 'off' && mode !== 'retain-on-failure') {
  throw new Error('PLAYCAST_MODE must be on, off or retain-on-failure.');
}

export default defineConfig({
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
      language,
      traceFrames: true, // Only include raw trace stills in this synthetic project.
      actionSnapshots: true, // Resolve geometry on offline trace snapshots after all tests finish.
      fields: ['Equipment', 'Quantity', 'Rental days', 'discount', 'total', 'message-count'],
      source: !shareDemo,
      dom: true,
      console: true,
      network: 'body',
      includeTrace: shareDemo ? false : 'on-failure',
      performanceFile: failureDemo ? undefined : process.env.PLAYCAST_K6_SUMMARY,
    } satisfies PlaycastReporterOptions],
    ['html', { open: 'never', outputFolder: failureDemo ? 'playwright-report-failure' : 'playwright-report' }],
  ],
  use: {
    trace: 'on', // Supply browser snapshots and console messages, plus HTTP evidence for both projects.
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    { name: 'api', testMatch: '**/*.api.spec.ts' },
    {
      name: 'ui',
      testMatch: '**/*.ui.spec.ts',
      use: {
        browserName: 'chromium',
        channel: process.env.PW_CHANNEL || undefined,
        video: mode,
      },
    },
  ],
});
