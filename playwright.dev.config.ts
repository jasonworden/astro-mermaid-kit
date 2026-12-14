import { defineConfig, devices } from '@playwright/test';

// Browser checks against `astro dev`, run by scripts/dev-check.mjs. The fixture is a copy of
// satteri-shiki with the packed tarball installed, not the workspace link: Vite's dependency
// optimiser treats a linked package differently, which hides dev-only failures. The script sets
// DEV_CHECK_ROOT to the folder holding the two copies.
const root = process.env.DEV_CHECK_ROOT;
if (!root) throw new Error('playwright.dev.config.ts is run by scripts/dev-check.mjs');

const SERVERS = [
  // The integration injects the runtime and the stylesheet.
  { name: 'dev-injected', dir: 'satteri-shiki', port: 4501, env: {} },
  // inject: false; /assets/ gets the runtime from <MermaidAssets />.
  {
    name: 'dev-mermaid-assets',
    dir: 'satteri-shiki-inject-off',
    port: 4502,
    env: { MERMAID_KIT_INJECT: 'false' },
  },
];

export default defineConfig({
  testDir: 'tests/e2e-dev',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { colorScheme: 'light' },
  webServer: SERVERS.map(({ dir, port, env }) => ({
    // `--ignore-lock` keeps the server in the foreground, as in playwright.config.ts.
    command: `pnpm exec astro dev --port ${port} --ignore-lock`,
    cwd: `${root}/${dir}`,
    env: { ...env, ASTRO_TELEMETRY_DISABLED: '1' },
    // A page with no diagram: the server answers once it is ready, before any browser has
    // asked for the client code, so the test's load is the first one.
    url: `http://localhost:${port}/plain/`,
    // A cold start includes Vite's first dependency optimisation.
    timeout: 120_000,
    reuseExistingServer: false,
  })),
  projects: SERVERS.map(({ name, port }) => ({
    name,
    use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${port}` },
  })),
});
