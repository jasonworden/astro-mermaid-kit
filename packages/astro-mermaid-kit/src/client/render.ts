// Renders every `pre.mermaid` on the page for one colour mode. This file holds no colours
// of its own: the client config carries the ready `mermaid.initialize()` object for each
// mode.
import { registerIconPacks } from './icons.js';
import type { ClientConfig } from './index.js';

export type Mode = 'light' | 'dark';

export function currentMode(darkSelector: string): Mode {
  return document.documentElement.matches(darkSelector) ? 'dark' : 'light';
}

export interface Renderer {
  /**
   * Render the page's diagrams for `mode`. Resolves when this request is done; a request
   * that is queued behind a running render resolves at once.
   */
  render(mode: Mode): Promise<void>;
  /**
   * For a page that may have new diagrams: render for `mode`, but only if a diagram is
   * neither rendered nor being rendered.
   */
  refresh(mode: Mode): Promise<void>;
}

/**
 * Serializes renders: `mermaid.run()` mutates the diagram nodes, so two overlapping calls
 * (for example fast theme toggles) corrupt each other's input and throw "Syntax error in
 * text". Only one render runs at a time; a request that arrives mid-render is coalesced,
 * and the last one is applied afterwards.
 */
export function createRenderer(
  config: ClientConfig,
  afterRender?: () => Promise<void> | void,
): Renderer {
  let rendering: Element[] | null = null;
  let pendingMode: Mode | null = null;
  // Set when a diagram turns up that the running render did not take.
  let pendingNew = false;

  async function render(mode: Mode): Promise<void> {
    if (rendering) {
      pendingMode = mode;
      return;
    }
    const nodes = [...document.querySelectorAll<HTMLPreElement>('pre.mermaid')];
    if (nodes.length) {
      rendering = nodes;
      // Restore each diagram's raw source before re-rendering so the toggle can switch
      // themes repeatedly without a page reload. Use textContent (not innerHTML) so arrow
      // syntax like `-->` is never HTML-parsed.
      const sources = nodes.map((el) => el.getAttribute('data-diagram') || el.textContent || '');
      nodes.forEach((el, i) => {
        el.removeAttribute('data-processed');
        el.textContent = sources[i]!;
      });
      try {
        // Loaded on demand so pages without diagrams never download the library.
        const { default: mermaid } = await import('mermaid');
        // Before the first run, so the first drawing already has its icons.
        registerIconPacks(mermaid, config.iconPacks);
        mermaid.initialize(
          (mode === 'dark' ? config.dark : config.light) as Parameters<
            typeof mermaid.initialize
          >[0],
        );
        // `suppressErrors` keeps one bad diagram from stopping the ones after it. A
        // diagram that fails keeps its source text, and the next render retries it.
        await mermaid.run({ querySelector: 'pre.mermaid', suppressErrors: true });
        // `suppressErrors` also hides which diagrams failed; a drawn one has an <svg>.
        const failed = nodes.filter((el) => !el.querySelector('svg')).length;
        if (failed) {
          console.error(
            `[astro-mermaid-kit] ${failed} of ${nodes.length} diagrams failed to render and show their source instead.`,
          );
        }
      } catch (error) {
        // A failed load or render leaves the source in place; the next render retries.
        console.error('[astro-mermaid-kit] Mermaid failed to load or render.', error);
      }
      // Mermaid empties a diagram before drawing it and leaves it empty when the drawing
      // fails, so put back the source of every diagram that has no drawing.
      nodes.forEach((el, i) => {
        if (!el.querySelector('svg')) el.textContent = sources[i]!;
      });
      try {
        await afterRender?.();
      } catch (error) {
        // The diagrams are drawn; a failed enhancement must not stop later renders.
        console.error('[astro-mermaid-kit] The lightbox failed to set up.', error);
      }
    }
    rendering = null;
    const next = pendingMode;
    const sawNew = pendingNew;
    pendingMode = null;
    pendingNew = false;
    if (sawNew || (next !== null && next !== mode)) void render(next ?? mode);
  }

  function refresh(mode: Mode): Promise<void> {
    const all = document.querySelectorAll('pre.mermaid');
    if (rendering) {
      if ([...all].some((el) => !rendering!.includes(el))) {
        pendingNew = true;
        pendingMode = mode;
      }
      return Promise.resolve();
    }
    if ([...all].some((el) => el.getAttribute('data-processed') !== 'true')) return render(mode);
    return Promise.resolve();
  }

  return { render, refresh };
}
