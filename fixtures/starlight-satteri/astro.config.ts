import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';
import { mermaidGrammar } from 'astro-mermaid-kit/grammar';
import { placeKit, shared } from '../shared/fixture-config';

// Starlight on Astro's default Sätteri processor, with validation on.
export default defineConfig({
  ...shared,
  integrations: placeKit(mermaidKit({ validate: 'mermaid-lint' }), [
    starlight({
      title: 'starlight-satteri',
      expressiveCode: { shiki: { langs: [mermaidGrammar] } },
    }),
  ]),
});
