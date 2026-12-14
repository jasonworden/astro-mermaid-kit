import { describe, expect, it } from 'vitest';
import { FIXTURES, page, parse } from './fixtures.js';

/** The routes `component.astro` renders again with `<MermaidDiagram>`, one per section. */
const COMPONENT_ROUTES = ['flowchart', 'mindmap-indent', 'html-in-source'];

/** A figure and its caption as HTML, re-serialised and with the whitespace between tags gone. */
function figureHtml(container: Element): string {
  const figure = container.querySelector('div.mermaid-figure');
  expect(figure).not.toBeNull();
  const caption = figure!.nextElementSibling;
  expect(caption?.matches('p.mermaid-caption')).toBe(true);
  return (figure!.outerHTML + caption!.outerHTML).replace(/>\s+</g, '><').replace(/\s+/g, ' ');
}

describe.each(FIXTURES)('<MermaidDiagram> on $name', (fixture) => {
  const component = parse(page(fixture, 'component'));

  it.each(COMPONENT_ROUTES)('renders the %s figure', (route) => {
    const section = component.getElementById(route);
    expect(section).not.toBeNull();
    const figure = section!.querySelector('div.mermaid-figure')!;
    // `<Code>`, with the kit's grammar, on every site: a component cannot hand a fence to
    // Expressive Code.
    const source = figure.querySelector(
      '.mermaid-source > pre.astro-code[data-language="mermaid"]',
    );
    expect(source?.querySelector('span[style]')).not.toBeNull();
    expect(figure.classList.contains('not-content')).toBe(fixture.starlight);
  });

  if (fixture.highlighter === 'shiki') {
    it.each(COMPONENT_ROUTES)('matches the Markdown figure for %s', (route) => {
      const markdown = parse(page(fixture, route)).body;
      expect(figureHtml(component.getElementById(route)!)).toBe(figureHtml(markdown));
    });
  }

  it('turns a fence in an MDX page into a figure', () => {
    const doc = parse(page(fixture, 'mdx-page'));
    const figures = doc.querySelectorAll('div.mermaid-figure');
    expect(figures).toHaveLength(1);
    expect(figures[0]!.querySelector('pre.mermaid')!.textContent).toBe(
      'flowchart TD\n  Markdown --> MDX',
    );
  });
});
