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
    // `--root`: the fixture copy has no package.json of its own (the install is in `root`), and
    // pnpm 10 runs `pnpm exec` from the nearest package root, not from `cwd`: without it the
    // server would serve `root`, where there are no pages. `--host 127.0.0.1` pins the address
    // family the checks use. `--ignore-lock` keeps the server in the foreground, as in
    // playwright.config.ts.
    command: `pnpm exec astro dev --root ${dir} --host 127.0.0.1 --port ${port} --ignore-lock`,
    cwd: root,
    env: { ...env, ASTRO_TELEMETRY_DISABLED: '1' },
    // A page with no diagram: the server answers once it is ready, before any browser has
    // asked for the client code, so the test's load is the first one.
    url: `http://127.0.0.1:${port}/plain/`,
    // A cold start includes Vite's first dependency optimisation.
    timeout: 120_000,
    reuseExistingServer: false,
    // Show the dev servers' output: without it a server that never answers fails with no reason.
    stdout: 'pipe',
    stderr: 'pipe',
  })),
  projects: SERVERS.map(({ name, port }) => ({
    name,
    use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${port}` },
  })),
});
