// Checks the packed tarball's file list, then installs it into a copy of the satteri-shiki
// fixture outside the workspace and builds it. This proves what a site installing from npm
// gets: the `files` and `exports` fields, the licence and README, and that `<MermaidDiagram>`, which ships as source and imports
// `astro-mermaid-kit/internal` and `astro-mermaid-kit/grammar`, resolves from a real
// node_modules. Run `pnpm build` first. Set KEEP_PACKED_INSTALL=1 to keep the temp dir.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const packageDir = join(root, 'packages', 'astro-mermaid-kit');
const fixture = 'satteri-shiki';

/** Pages to check, and what each must contain. */
const CHECKS = [
  { page: 'flowchart/index.html', needs: ['class="mermaid-figure"', 'class="mermaid-source"'] },
  // The <MermaidDiagram> page. Its source view is highlighted by Shiki (`astro-code`).
  { page: 'component/index.html', needs: ['class="mermaid-figure"', 'astro-code'] },
];

/** Files the tarball must hold, under its `package/` folder. */
const REQUIRED_FILES = ['LICENSE', 'README.md', 'package.json'];

/** The tarball's files, relative to its `package/` folder. */
function tarballFiles(tarball) {
  return execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
    .map((path) => path.replace(/^package\//, ''));
}

/** Problems with the tarball's file list: a required file missing, or a test file shipped. */
function checkTarball(files) {
  const problems = REQUIRED_FILES.filter((file) => !files.includes(file)).map(
    (file) => `lacks ${file}`,
  );
  const tests = files.filter((file) => /\.test\.[^/]+$/.test(basename(file)));
  if (tests.length) problems.push(`ships test files: ${tests.join(', ')}`);
  return problems;
}

/** Credentials the freshly resolved dependencies installed here must never see. */
const SECRETS = new Set(['GITHUB_TOKEN', 'GH_TOKEN', 'NODE_AUTH_TOKEN', 'NPM_TOKEN']);

/**
 * The environment for the install and build. Drops the settings pnpm sets for the script that
 * runs this one (they would point at the workspace), and, as defence in depth, every
 * `ACTIONS_*` variable (such as the OIDC token request URL and token) and token variable.
 */
function cleanEnv() {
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

function run(command, args, cwd) {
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

if (!existsSync(join(packageDir, 'dist', 'index.js'))) {
  console.error(
    'packed-install: packages/astro-mermaid-kit/dist is missing. Run pnpm build first.',
  );
  process.exit(1);
}

const temp = mkdtempSync(join(tmpdir(), 'astro-mermaid-kit-packed-'));
let failed = false;
try {
  run('pnpm', ['pack', '--pack-destination', temp], packageDir);
  const tarball = readdirSync(temp).find((file) => file.endsWith('.tgz'));
  if (!tarball) throw new Error('pnpm pack wrote no tarball');
  const problems = checkTarball(tarballFiles(join(temp, tarball)));
  if (problems.length) throw new Error(`the tarball ${problems.join('; ')}`);
  console.log(`packed-install: the tarball holds ${REQUIRED_FILES.join(', ')} and no test files`);

  // The fixture imports from ../shared, so both go in the temp dir side by side, and one
  // install at the top serves both.
  copyFixture(fixture, join(temp, fixture));
  copyFixture('shared', join(temp, 'shared'));
  const fixtureManifest = JSON.parse(readFileSync(join(temp, fixture, 'package.json'), 'utf8'));
  rmSync(join(temp, fixture, 'package.json'));
  rmSync(join(temp, 'shared', 'package.json'));
  const manifest = {
    name: 'astro-mermaid-kit-packed-install',
    private: true,
    type: 'module',
    dependencies: { ...fixtureManifest.dependencies, 'astro-mermaid-kit': `file:./${tarball}` },
    pnpm: { onlyBuiltDependencies: ['esbuild', 'sharp'] },
  };
  writeFileSync(join(temp, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  run('pnpm', ['install', '--prefer-offline', '--no-frozen-lockfile'], temp);
  run('pnpm', ['exec', 'astro', 'build', '--root', fixture], temp);

  const dist = join(temp, fixture, 'dist');
  for (const { page, needs } of CHECKS) {
    const file = join(dist, page);
    const html = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const missing = needs.filter((text) => !html.includes(text));
    if (!html) {
      console.error(`packed-install: ${page} was not built`);
      failed = true;
    } else if (missing.length) {
      console.error(`packed-install: ${page} lacks ${missing.join(', ')}`);
      failed = true;
    } else {
      console.log(`packed-install: ${page} ok`);
    }
  }

  // The stylesheet a site imports through its own CSS pipeline is self-contained: it has
  // mermaid-lightbox's rules inlined and no @import to resolve from the site's folders.
  const stylesheet = readFileSync(
    execFileSync(
      'node',
      [
        '--input-type=module',
        '-e',
        "console.log(new URL(import.meta.resolve('astro-mermaid-kit/styles.css')).pathname);",
      ],
      { cwd: temp, encoding: 'utf8', env: cleanEnv() },
    ).trim(),
    'utf8',
  );
  const stylesheetProblems = [
    ...(/@import\b/.test(stylesheet) ? ['has an @import'] : []),
    ...(stylesheet.includes('.mermaid-lightbox-image') ? [] : ['lacks the mermaid-lightbox rules']),
    ...(stylesheet.includes('pre.mermaid {') ? [] : ["lacks the kit's rules"]),
  ];
  if (stylesheetProblems.length) {
    console.error(`packed-install: astro-mermaid-kit/styles.css ${stylesheetProblems.join(', ')}`);
    failed = true;
  } else {
    console.log('packed-install: astro-mermaid-kit/styles.css is self-contained');
  }

  // The browser-safe entry resolves from a real install and runs without the integration.
  const config = execFileSync(
    'node',
    [
      '--input-type=module',
      '-e',
      "const m = await import('astro-mermaid-kit/mermaid-config'); " +
        "console.log(m.resolveMermaidConfig({ palette: 'rose-teal' }, 'dark').theme);",
    ],
    { cwd: temp, encoding: 'utf8', env: cleanEnv() },
  ).trim();
  if (config === 'base') {
    console.log('packed-install: astro-mermaid-kit/mermaid-config ok');
  } else {
    console.error(`packed-install: astro-mermaid-kit/mermaid-config gave ${config}`);
    failed = true;
  }
} catch (error) {
  console.error(`packed-install: ${error instanceof Error ? error.message : String(error)}`);
  failed = true;
} finally {
  if (process.env.KEEP_PACKED_INSTALL === '1') console.log(`packed-install: kept ${temp}`);
  else rmSync(temp, { recursive: true, force: true });
}

if (failed) process.exit(1);
console.log('packed-install: the packed package installs and builds');
