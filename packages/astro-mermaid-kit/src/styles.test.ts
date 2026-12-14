import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildStyles } from '../scripts/build-styles.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// The stylesheet the package exports is built (`pnpm build`) with mermaid-lightbox's inlined, so
// a site's own CSS pipeline never resolves a bare `@import` from the site's folders.
describe('the built stylesheet', () => {
  const { css, version } = buildStyles();

  it('has no @import', () => {
    expect(css).not.toMatch(/@import\b/);
  });

  it("holds mermaid-lightbox's rules first, then the kit's", () => {
    const lightbox = css.indexOf('.mermaid-lightbox-image');
    const kit = css.indexOf('pre.mermaid {');
    expect(lightbox).toBeGreaterThan(-1);
    expect(kit).toBeGreaterThan(lightbox);
    expect(css).toContain(':where(.mermaid-caption code)');
  });

  it('names the inlined mermaid-lightbox version, the one the kit depends on', () => {
    expect(version).toMatch(/^0\.7\.\d+$/);
    expect(css.split('\n')[0]).toContain(`mermaid-lightbox ${version}`);
  });

  it('is what dist/styles.css holds, and what the package exports', () => {
    expect(readFileSync(join(ROOT, 'dist', 'styles.css'), 'utf8')).toBe(css);
    const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(manifest.exports['./styles.css']).toBe('./dist/styles.css');
  });
});
