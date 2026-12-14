// Not public API. The `.astro` component ships as source, so it reaches the package's
// compiled modules through this one entry point (`astro-mermaid-kit/internal`).
export { mermaidAssets } from './assets.js';
export { diagramMeta, enlargeButtonAttributes } from './diagram-meta.js';
export { readState } from './state.js';
export { warnAboutCompressHtml } from './warnings.js';
