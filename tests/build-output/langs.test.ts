import { describe, expect, it } from 'vitest';
import { FIXTURES, figureHtml, page, parse } from './fixtures.js';

// `langs: ['mermaid', 'mmd']` (fixture-config.ts) on both processors: Sätteri and unified (remark).
const fixtures = FIXTURES.filter((f) => ['satteri-shiki', 'unified-shiki'].includes(f.name));

describe.each(fixtures)('fence languages on $name', (fixture) => {
  const doc = parse(page(fixture, 'langs'));

  it('turns the mmd fence into a figure, and no other fence', () => {
    const diagrams = [...doc.querySelectorAll('div.mermaid-figure > pre.mermaid')];
    expect(diagrams.map((pre) => pre.textContent)).toEqual(['flowchart LR\n  Fence --> Figure']);
  });

  it('builds the same figure as a mermaid fence, with the source view highlighted as Mermaid', () => {
    const html = figureHtml(doc.body);
    expect(html).toContain('aria-label="Enlarge flowchart"');
    expect(html).toContain('<code>flowchart</code>');
    const source = doc.querySelector('div.mermaid-source pre');
    expect(source?.getAttribute('data-language')).toBe('mermaid');
  });

  it('leaves the fence in an unlisted language a code block', () => {
    const blocks = [...doc.querySelectorAll('pre:not(.mermaid)')].filter(
      (pre) => !pre.closest('.mermaid-figure'),
    );
    expect(blocks.map((pre) => pre.textContent)).toEqual(['flowchart LR\n  Fence --> Code']);
  });

  it('still turns a mermaid fence into a figure', () => {
    expect(parse(page(fixture, 'flowchart')).querySelectorAll('div.mermaid-figure')).toHaveLength(
      1,
    );
  });
});
