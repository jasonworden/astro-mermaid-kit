import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';
import { mermaidGrammar } from 'astro-mermaid-kit/grammar';

// The docs site is built with the kit: Starlight on Astro's default Sätteri processor, with the
// kit's defaults and validation on, so the site exercises what it documents. `site` is not set
// because the address is undecided.
export default defineConfig({
  // The kit's `<MermaidDiagram>` needs lossless HTML; Markdown fences do not, but it keeps the
  // build free of the integration's warning.
  compressHTML: true,
  integrations: [
    mermaidKit({ validate: 'mermaid-lint' }),
    starlight({
      title: 'astro-mermaid-kit',
      expressiveCode: { shiki: { langs: [mermaidGrammar] } },
      sidebar: [
        {
          label: 'Guide',
          items: [
            'getting-started',
            'options',
            'palettes',
            'feeds',
            'validation',
            'components',
            'manual-setup',
            'coming-from-astro-mermaid',
          ],
        },
        'gallery',
      ],
    }),
  ],
});
