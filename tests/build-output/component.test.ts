import { describe, expect, it } from 'vitest';
import { COMPONENT_ROUTES, FIXTURES, figureHtml, page, parse } from './fixtures.js';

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

  describe('with a part left out by its props', () => {
    const figure = (id: string) =>
      component.getElementById(id)!.querySelector('div.mermaid-figure')!;
    const caption = (id: string) => figure(id).nextElementSibling;

    it('caption={false}: no caption, everything else kept', () => {
      expect(caption('no-caption')).toBeNull();
      expect(figure('no-caption').querySelector('.mermaid-enlarge')).not.toBeNull();
      expect(figure('no-caption').querySelector('.mermaid-source')).not.toBeNull();
    });

    it('sourceView={false}: no source view, everything else kept', () => {
      expect(figure('no-source-view').querySelector('.mermaid-source')).toBeNull();
      expect(figure('no-source-view').querySelector('.mermaid-enlarge')).not.toBeNull();
      expect(caption('no-source-view')?.matches('p.mermaid-caption')).toBe(true);
    });

    it('lightbox={false}: no Enlarge button and no source view, which only the lightbox shows', () => {
      expect(figure('no-lightbox').querySelector('.mermaid-enlarge')).toBeNull();
      expect(figure('no-lightbox').querySelector('pre.mermaid')!.dataset.lightbox).toBe('off');
      expect(figure('no-lightbox').querySelector('.mermaid-source')).toBeNull();
      expect(caption('no-lightbox')?.matches('p.mermaid-caption')).toBe(true);
    });

    it('all three off: the diagram alone in its figure', () => {
      expect([...figure('bare').children].map((child) => child.tagName)).toEqual(['PRE']);
      expect(caption('bare')).toBeNull();
      expect(figure('bare').classList.contains('not-content')).toBe(fixture.starlight);
    });

    it('all three on: the same figure as without the props', () => {
      expect(figureHtml(component.getElementById('all-on')!)).toBe(
        figureHtml(component.getElementById('flowchart')!),
      );
    });
  });

  it('turns a fence in an MDX page into a figure', () => {
    const doc = parse(page(fixture, 'mdx-page'));
    const figures = doc.querySelectorAll('div.mermaid-figure');
    expect(figures).toHaveLength(1);
    expect(figures[0]!.querySelector('pre.mermaid')!.textContent).toBe(
      'flowchart TD\n  Markdown --> MDX',
    );
  });
});
