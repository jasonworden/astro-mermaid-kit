// Runs the browser checks in tests/e2e-dev against `astro dev`, on copies of satteri-shiki with
// the packed tarball installed: one with the injected runtime, one with inject: false and
// <MermaidAssets />. A workspace link hides dev-only failures (Vite optimises a linked package
// differently from an installed one), so this uses a real install. Run `pnpm build` first.
// Set KEEP_DEV_CHECK=1 to keep the temp dir.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FIXTURE, cleanEnv, packAndInstall, root } from './packed-copy.mjs';

const temp = mkdtempSync(join(tmpdir(), 'astro-mermaid-kit-dev-'));
let failed = false;
try {
  packAndInstall(temp);
  // A second copy for the inject-off server, so the two dev servers keep separate Vite caches.
  // It shares the install and ../shared with the first.
  cpSync(join(temp, FIXTURE), join(temp, `${FIXTURE}-inject-off`), { recursive: true });
  execFileSync('pnpm', ['exec', 'playwright', 'test', '--config', 'playwright.dev.config.ts'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...cleanEnv(), DEV_CHECK_ROOT: temp },
  });
} catch (error) {
  console.error(`dev-check: ${error instanceof Error ? error.message : String(error)}`);
  failed = true;
} finally {
  if (process.env.KEEP_DEV_CHECK === '1') console.log(`dev-check: kept ${temp}`);
  else rmSync(temp, { recursive: true, force: true });
}

if (failed) process.exit(1);
console.log('dev-check: diagrams draw in astro dev, injected and from <MermaidAssets />');
