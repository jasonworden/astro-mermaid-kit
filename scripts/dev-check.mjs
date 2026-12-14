// Runs the browser checks in tests/e2e-dev against `astro dev`, on copies of fixtures with the
// packed tarball installed:
// - satteri-shiki with the injected runtime, and again with inject: false and <MermaidAssets />;
// - starlight-satteri, where <MermaidDiagram> gets Expressive Code's <Code> through Starlight.
//   It has its own install, so `astro-expressive-code` is only where pnpm puts Starlight's copy.
// A workspace link hides dev-only failures (Vite optimises a linked package differently from an
// installed one), so this uses real installs. Run `pnpm build` first.
// Set KEEP_DEV_CHECK=1 to keep the temp dir.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FIXTURE, cleanEnv, installCopy, pack, root } from './packed-copy.mjs';

/** The folders under the temp dir that hold the two installs, and the Expressive Code site. */
const SHIKI_DIR = 'shiki-site';
const EXPRESSIVE_CODE_DIR = 'expressive-code-site';
const EXPRESSIVE_CODE_FIXTURE = 'starlight-satteri';

const temp = mkdtempSync(join(tmpdir(), 'astro-mermaid-kit-dev-'));
let failed = false;
try {
  const tarball = pack(temp);
  // Each install in its own folder, side by side: an install inside another's folder would
  // run the outer one's Astro.
  for (const dir of [SHIKI_DIR, EXPRESSIVE_CODE_DIR]) mkdirSync(join(temp, dir));
  installCopy(join(temp, SHIKI_DIR), tarball);
  // A second copy for the inject-off server, so the two dev servers keep separate Vite caches.
  // It shares the install and ../shared with the first.
  cpSync(join(temp, SHIKI_DIR, FIXTURE), join(temp, SHIKI_DIR, `${FIXTURE}-inject-off`), {
    recursive: true,
  });
  installCopy(join(temp, EXPRESSIVE_CODE_DIR), tarball, EXPRESSIVE_CODE_FIXTURE);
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
console.log(
  'dev-check: diagrams draw in astro dev, injected, from <MermaidAssets /> and with Expressive Code',
);
