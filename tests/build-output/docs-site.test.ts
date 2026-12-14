import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pageScripts, parse, sourceOf } from './fixtures.js';

// The docs site is built by `pnpm docs:build`, which `pnpm build:fixtures` runs too.
const DIST = 'docs-site/dist';

const PAGES = [
  '',
  'getting-started',
  'options',
  'palettes',
  'feeds',
  'validation',
  'components',
  'manual-setup',
  'coming-from-astro-mermaid',
  'gallery',
];

/** The shared content page each Gallery diagram is copied from: one per diagram type. */
const GALLERY_ROUTES = [
  'architecture',
  'block',
  'c4-context',
  'c4-container',
  'c4-component',
  'c4-dynamic',
  'c4-deployment',
  'class-diagram',
  'er-diagram',
  'flowchart',
  'gantt',
  'git-graph',
  'journey',
  'kanban',
  'mindmap',
  'packet',
  'pie',
  'quadrant-chart',
  'radar',
  'requirement-diagram',
  'sankey',
  'sequence-diagram',
  'state-diagram',
  'timeline',
  'treemap',
  'xychart',
];

function docsPage(route: string) {
  const file = join(DIST, route, 'index.html');
  if (!existsSync(file)) {
    throw new Error(`${file} is missing; run pnpm docs:build first`);
  }
  return parse(readFileSync(file, 'utf8'));
}

describe('the docs site', () => {
  it.each(PAGES)('builds /%s', (route) => {
    const doc = docsPage(route);
    expect(doc.querySelector('h1, .hero h1')).not.toBeNull();
  });

  it('sends only the four icons the Gallery uses, inline, with the runtime', () => {
    const doc = docsPage('gallery');
    const code = pageScripts(DIST, doc).join('\n');
    for (const name of ['cloudflare-icon', 'github-actions', 'postgresql', 'astro']) {
      expect(code).toContain(name);
    }
    // Icons the site does not use, from the same sets.
    expect(code).not.toContain('nginx');
    expect(code).not.toContain('astro-icon');
    expect(code).not.toContain('githubactions');
  });

  it('draws the home page diagram as a kit figure', () => {
    expect(docsPage('').querySelectorAll('div.mermaid-figure')).toHaveLength(1);
  });

  it('has one mermaid-figure per diagram type on the Gallery page', () => {
    const figures = docsPage('gallery').querySelectorAll('div.mermaid-figure');
    // One per type, and the architecture diagram drawn with icons from the `logos` pack.
    expect(figures).toHaveLength(GALLERY_ROUTES.length + 1);

    // Each figure holds the source of its own shared content page, so no type is missing or
    // repeated.
    const sources = [...figures].map((figure) => figure.querySelector('pre.mermaid')!.textContent);
    const withIcons = sources.filter((source) => source!.includes('(logos:'));
    expect(withIcons).toHaveLength(1);
    expect(withIcons[0]).toMatch(/^architecture-beta\n/);
    expect(sources.filter((source) => !withIcons.includes(source))).toEqual(
      GALLERY_ROUTES.map(sourceOf),
    );
  });
});
