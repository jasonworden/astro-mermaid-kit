import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse, sourceOf } from './fixtures.js';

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

  it('draws the home page diagram as a kit figure', () => {
    expect(docsPage('').querySelectorAll('div.mermaid-figure')).toHaveLength(1);
  });

  it('has one mermaid-figure per diagram type on the Gallery page', () => {
    const figures = docsPage('gallery').querySelectorAll('div.mermaid-figure');
    expect(figures).toHaveLength(GALLERY_ROUTES.length);

    // Each figure holds the source of its own shared content page, so no type is missing or
    // repeated.
    const sources = [...figures].map((figure) => figure.querySelector('pre.mermaid')!.textContent);
    expect(sources).toEqual(GALLERY_ROUTES.map(sourceOf));
  });
});
