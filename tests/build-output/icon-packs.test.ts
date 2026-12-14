import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  fixtureIconPacks,
  KIT_ICON_COLOUR,
  KITREMOTE_ICON_COLOUR,
} from '../../fixtures/shared/icon-packs.js';
import { FIXTURES, page, pageScripts, parse, sourceOf } from './fixtures.js';

// Every fixture registers the same two packs: `kit` inline and `kitremote` by URL. Icons are a
// browser concern, so the Markdown adapters treat a diagram with icons like any other.
const ROUTES = ['architecture-icons', 'icon-shapes'];

describe.each(FIXTURES)('icon packs on $name', (fixture) => {
  const dist = join(fixture.dir, 'dist');

  it.each(ROUTES)('/%s/ has the diagram, unchanged, in a figure', (route) => {
    const doc = parse(page(fixture, route));
    const diagrams = doc.querySelectorAll('.mermaid-figure > pre.mermaid');
    expect(diagrams).toHaveLength(1);
    expect(diagrams[0]!.getAttribute('data-diagram')).toBe(sourceOf(route));
  });

  it('serves the URL pack', () => {
    const file = join(dist, 'icons', 'kitremote.json');
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, 'utf8')).toContain(KITREMOTE_ICON_COLOUR);
  });

  it('sends the inline set with the runtime, and the URL pack only by its URL', () => {
    const code = pageScripts(dist, parse(page(fixture, 'architecture-icons'))).join('\n');
    // Bundled and minified, so the config is a JS object literal rather than JSON.
    const [, url] = fixtureIconPacks() as [unknown, { url: string }];
    expect(code).toContain(url.url);
    expect(code).toContain(KIT_ICON_COLOUR);
    expect(code).not.toContain(KITREMOTE_ICON_COLOUR);
  });
});
