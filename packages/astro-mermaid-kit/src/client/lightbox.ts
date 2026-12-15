// The enlarged view of a diagram comes from the mermaid-lightbox library. The page's
// markup already has each diagram's figure and Enlarge button, so the library uses those
// and takes each diagram's name from its button. Each figure also holds a hidden,
// highlighted copy of the diagram's source (`.mermaid-source`), which the library's `</>`
// button shows and hides.
//
// Like Mermaid itself, the library is loaded only on a page that has a diagram, and only
// with a dynamic import.
import type { LightboxHandle } from '@merfolk-js/mermaid-lightbox';

export interface Lightbox {
  /** Enhance the page's diagrams, once per page. Loads the library the first time. */
  enhance(): Promise<void>;
  /** Close the open dialog, if any: its copy of the diagram keeps the old colours. */
  close(): void;
}

export function createLightbox(enabled: boolean): Lightbox {
  let handle: LightboxHandle | undefined;
  // Astro's view transitions swap in a new <body>, which takes the dialog with it. A
  // new body is how a new page is told apart from the one already enhanced.
  let enhancedBody: HTMLElement | undefined;
  let loading: Promise<void> | undefined;

  async function enhanceOnce() {
    if (enhancedBody === document.body) return;
    const { enhanceMermaid } = await import('@merfolk-js/mermaid-lightbox');
    if (enhancedBody === document.body) return;
    handle?.destroy();
    // `<MermaidDiagram lightbox={false}>` marks its diagram, which gets no Enlarge button.
    handle = enhanceMermaid({ selector: "pre.mermaid:not([data-lightbox='off'])" });
    enhancedBody = document.body;
  }

  return {
    enhance() {
      if (!enabled) return Promise.resolve();
      loading = (loading ?? Promise.resolve()).then(enhanceOnce, enhanceOnce);
      return loading;
    },
    close() {
      handle?.close();
    },
  };
}
