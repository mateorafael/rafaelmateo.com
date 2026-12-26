/**
 * Playwright config for the in-repo tests under tests/.
 * CI builds first, then this serves dist/ with `astro preview`.
 * Locally, a build runs first unless a preview server is already up.
 */
import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';

// While the site is on break (src/data/siteMode.ts), the full-portfolio specs are
// skipped and tests/break.spec.ts covers the break page. Set SITE_ON_BREAK = false
// to run the full suite again.
const onBreak = /SITE_ON_BREAK\s*=\s*true/.test(readFileSync('./src/data/siteMode.ts', 'utf8'));

const port = 4321;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  testIgnore: onBreak ? /^(?!.*break\.spec\.ts$).*\.spec\.ts$/ : undefined,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    locale: 'en-US',
    trace: 'on-first-retry',
  },
  webServer: {
    command: process.env.CI
      ? `npx astro preview --host 127.0.0.1 --port ${port}`
      : `npx astro build && npx astro preview --host 127.0.0.1 --port ${port}`,
    url: `${baseURL}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
