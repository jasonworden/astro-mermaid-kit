// Checks the packed tarball's file list, then installs it into a copy of the satteri-shiki
// fixture outside the workspace and builds it. This proves what a site installing from npm
// gets: the `files` and `exports` fields, the licence and README, and that `<MermaidDiagram>`, which ships as source and imports
// `astro-mermaid-kit/internal` and `astro-mermaid-kit/grammar`, resolves from a real
// node_modules. Run `pnpm build` first. Set KEEP_PACKED_INSTALL=1 to keep the temp dir.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { FIXTURE as fixture, cleanEnv, packAndInstall, run } from './packed-copy.mjs';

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

const temp = mkdtempSync(join(tmpdir(), 'astro-mermaid-kit-packed-'));
let failed = false;
try {
  const tarball = packAndInstall(temp);
  const problems = checkTarball(tarballFiles(join(temp, tarball)));
  if (problems.length) throw new Error(`the tarball ${problems.join('; ')}`);
  console.log(`packed-install: the tarball holds ${REQUIRED_FILES.join(', ')} and no test files`);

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
