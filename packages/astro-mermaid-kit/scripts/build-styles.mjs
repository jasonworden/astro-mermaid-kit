// Builds dist/styles.css, the stylesheet the package exports, from src/styles.css with
// mermaid-lightbox's stylesheet inlined in place of its `@import`. A site that imports the
// kit's stylesheet through its own CSS pipeline (Tailwind, say) resolves a bare `@import` from
// its own folders, not from the kit's dependencies, and can silently get another version of
// mermaid-lightbox or none. The built file has no `@import`, so what the kit ships is what the
// site gets. Run by `pnpm build`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIGHTBOX_IMPORT = "@import 'mermaid-lightbox/style.css';";
/** The import and the source's note on it, which the built file replaces. */
const LIGHTBOX_IMPORT_WITH_NOTE =
  /(?:\/\*[^]*?in place of this import\. \*\/\n)?@import 'mermaid-lightbox\/style\.css';/;

/** The folder holding the package.json of the package `file` belongs to. */
function packageRoot(file) {
  let dir = dirname(file);
  while (!existsSync(join(dir, 'package.json'))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error(`build-styles: no package.json above ${file}`);
    dir = parent;
  }
  return dir;
}

/** The built stylesheet's text, and the mermaid-lightbox version it inlines. */
export function buildStyles() {
  const source = readFileSync(join(ROOT, 'src', 'styles.css'), 'utf8');
  if (source.split(LIGHTBOX_IMPORT).length !== 2) {
    throw new Error(`build-styles: src/styles.css must hold ${LIGHTBOX_IMPORT} exactly once`);
  }
  // Resolved from the kit's own dependencies, as installed for this build.
  const lightboxFile = createRequire(join(ROOT, 'package.json')).resolve(
    'mermaid-lightbox/style.css',
  );
  const { version } = JSON.parse(
    readFileSync(join(packageRoot(lightboxFile), 'package.json'), 'utf8'),
  );
  const lightbox = readFileSync(lightboxFile, 'utf8').trim();
  if (/@import\b/.test(lightbox)) {
    throw new Error('build-styles: mermaid-lightbox/style.css has an @import to inline too');
  }
  const css =
    `/* astro-mermaid-kit's stylesheet, built from src/styles.css. It inlines mermaid-lightbox ${version}'s\n` +
    `   style.css first, where the source imports it, so it loads nothing else. */\n` +
    source.replace(
      LIGHTBOX_IMPORT_WITH_NOTE,
      `/* mermaid-lightbox ${version}, style.css */\n${lightbox}\n/* end of mermaid-lightbox ${version} */`,
    );
  return { css, version };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { css, version } = buildStyles();
  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  writeFileSync(join(ROOT, 'dist', 'styles.css'), css);
  console.log(`build-styles: wrote dist/styles.css with mermaid-lightbox ${version} inlined`);
}
