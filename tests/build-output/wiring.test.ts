import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';

const DIST = 'fixtures/satteri-shiki/dist';

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
// Parsed only: the assets are read from dist/ below, so happy-dom must not fetch them.
const window = new Window({
  settings: {
    disableCSSFileLoading: true,
    disableJavaScriptFileLoading: true,
    handleDisabledFileLoadingAsSuccess: true,
  },
});
const doc = new window.DOMParser().parseFromString(html, 'text/html');

/** A built asset, by the root-relative URL the page uses for it. */
const asset = (url: string) => readFileSync(join(DIST, url), 'utf8');

/** Every script the page runs: inline ones and the module files it links. */
function pageScripts(): string {
  const scripts = [...doc.querySelectorAll('script')];
  return scripts
    .map((script) => {
      const src = script.getAttribute('src');
      return src ? asset(src) : (script.textContent ?? '');
    })
    .join('\n');
}

/** Every stylesheet the page uses: inline `<style>` and linked files. */
function pageCss(): string {
  const inline = [...doc.querySelectorAll('style')].map((style) => style.textContent ?? '');
  const linked = [...doc.querySelectorAll('link[rel="stylesheet"]')].map((link) =>
    asset(link.getAttribute('href')!),
  );
  return [...inline, ...linked].join('\n');
}

describe('the default pipeline (Sätteri with Shiki)', () => {
  it('replaces the mermaid fence with the full figure', () => {
    const figure = doc.querySelector('div.mermaid-figure');
    expect(figure).not.toBeNull();

    const pre = figure!.querySelector(':scope > pre.mermaid');
    expect(pre).not.toBeNull();
    expect(pre!.classList.contains('astro-code')).toBe(false);
    expect(pre!.textContent).toBe('flowchart LR\n  A --> B');

    expect(figure!.querySelector(':scope > button.mermaid-enlarge')).not.toBeNull();

    const source = figure!.querySelector(':scope > div.mermaid-source');
    expect(source).not.toBeNull();
    expect(source!.hasAttribute('hidden')).toBe(true);
    // Highlighted by Astro's Shiki step, with the kit's grammar registered.
    const highlighted = source!.querySelector('pre.astro-code[data-language="mermaid"]');
    expect(highlighted).not.toBeNull();
    expect(highlighted!.querySelector('span[style]')).not.toBeNull();

    const caption = figure!.nextElementSibling;
    expect(caption?.matches('p.mermaid-caption')).toBe(true);
    expect(caption!.textContent).toContain('flowchart');
  });

  it('loads the browser runtime with its config inlined', () => {
    const scripts = pageScripts();
    expect(scripts).toContain("html[data-theme='dark']");
    expect(scripts).toContain('dagre');
  });

  it('includes the stylesheet and the palette variables', () => {
    const css = pageCss();
    expect(css).toContain('.mermaid-caption');
    expect(css).toContain('--mermaid-accent');
  });
});
