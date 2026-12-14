import { defineConfig, devices } from '@playwright/test';
import { FIXTURES } from './tests/build-output/fixtures.js';
import type { FixtureOptions } from './tests/e2e/helpers.js';

const CI = !!process.env.CI;

/** Each fixture's preview server gets its own port: 4401 for the first, 4405 for the last. */
const port = (index: number) => 4401 + index;

// Browser tests for the kit's runtime on every fixture site: rendering, colour modes, the
// lightbox and view transitions. They run against `astro preview`, so run `pnpm build` and
// `pnpm build:fixtures` first.
export default defineConfig<FixtureOptions>({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    // Start every test in light mode, whatever the machine's setting: Starlight follows it.
    colorScheme: 'light',
    trace: 'on-first-retry',
  },
  webServer: FIXTURES.map((fixture, index) => ({
    // Astro 7 moves `astro preview` to the background when it detects a coding agent, which
    // makes the command exit at once. `--ignore-lock` keeps it in the foreground, where
    // Playwright can stop it when the run ends.
    command: `pnpm exec astro preview --port ${port(index)} --ignore-lock`,
    cwd: fixture.dir,
    // Not every fixture has a home page; every one has the flowchart.
    url: `http://localhost:${port(index)}/flowchart/`,
    reuseExistingServer: !CI,
  })),
  projects: FIXTURES.map((fixture, index) => ({
    name: fixture.name,
    use: {
      ...devices['Desktop Chrome'],
      baseURL: `http://localhost:${port(index)}`,
      fixture,
    },
  })),
});
