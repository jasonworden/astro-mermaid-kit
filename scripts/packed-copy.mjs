// Packs the package and installs the tarball into a copy of a fixture outside the workspace, as
// a site installing from npm gets it: the kit is a real package in node_modules, not a
// workspace link. Used by packed-install.mjs (the build and file checks) and dev-check.mjs
// (astro dev in a browser). Run `pnpm build` first.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const packageDir = join(root, 'packages', 'astro-mermaid-kit');
export const FIXTURE = 'satteri-shiki';

/** Credentials the freshly resolved dependencies installed here must never see. */
const SECRETS = new Set(['GITHUB_TOKEN', 'GH_TOKEN', 'NODE_AUTH_TOKEN', 'NPM_TOKEN']);

/**
 * The environment for the install and build. Drops the settings pnpm sets for the script that
 * runs this one (they would point at the workspace), and, as defence in depth, every
 * `ACTIONS_*` variable (such as the OIDC token request URL and token) and token variable.
 */
export function cleanEnv() {
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
  for (const key of Object.keys(env)) {
    if (
      key.startsWith('npm_') ||
      key.startsWith('PNPM_SCRIPT') ||
      key.startsWith('ACTIONS_') ||
      SECRETS.has(key)
    ) {
      delete env[key];
    }
  }
  return env;
}

export function run(command, args, cwd) {
  console.log(`\n$ ${command} ${args.join(' ')}   (in ${cwd})`);
  execFileSync(command, args, { cwd, stdio: 'inherit', env: cleanEnv() });
}

/** Copies a fixture folder without its install and build output. */
function copyFixture(name, to) {
  cpSync(join(root, 'fixtures', name), to, {
    recursive: true,
    filter: (path) => !['node_modules', 'dist', '.astro'].includes(basename(path)),
  });
}

/** Packs the package into `to` and returns the tarball's path. Exits when it has not been built. */
export function pack(to) {
  if (!existsSync(join(packageDir, 'dist', 'index.js'))) {
    console.error('packages/astro-mermaid-kit/dist is missing. Run pnpm build first.');
    process.exit(1);
  }
  run('pnpm', ['pack', '--pack-destination', to], packageDir);
  const tarball = readdirSync(to).find((file) => file.endsWith('.tgz'));
  if (!tarball) throw new Error('pnpm pack wrote no tarball');
  return join(to, tarball);
}

/**
 * Copies a fixture and `shared` into `dir` and installs the fixture's dependencies there, with
 * the kit from the tarball. The site gets only what its own manifest lists, as a site installing
 * from npm does.
 */
export function installCopy(dir, tarball, fixture = FIXTURE) {
  // The fixture imports from ../shared, so both go in `dir` side by side, and one install at
  // the top serves both.
  copyFixture(fixture, join(dir, fixture));
  copyFixture('shared', join(dir, 'shared'));
  const fixtureManifest = JSON.parse(readFileSync(join(dir, fixture, 'package.json'), 'utf8'));
  rmSync(join(dir, fixture, 'package.json'));
  rmSync(join(dir, 'shared', 'package.json'));
  const manifest = {
    name: 'astro-mermaid-kit-packed-install',
    private: true,
    type: 'module',
    dependencies: {
      ...fixtureManifest.dependencies,
      '@merfolk-js/astro-mermaid-kit': `file:${tarball}`,
    },
    pnpm: { onlyBuiltDependencies: ['esbuild', 'sharp'] },
  };
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  run('pnpm', ['install', '--prefer-offline', '--no-frozen-lockfile'], dir);
}

/**
 * Packs the package into `temp`, copies the satteri-shiki fixture and `shared` there, and
 * installs. Returns the tarball's file name.
 */
export function packAndInstall(temp) {
  const tarball = pack(temp);
  installCopy(temp, tarball);
  return basename(tarball);
}
