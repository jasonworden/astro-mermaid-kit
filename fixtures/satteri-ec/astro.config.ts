import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import expressiveCode from 'astro-expressive-code';
import mermaidKit from 'astro-mermaid-kit';
import { mermaidGrammar } from 'astro-mermaid-kit/grammar';
import { placeKit, shared } from '../shared/fixture-config';

// Sätteri with Expressive Code. The site registers the kit's grammar with Expressive Code.
export default defineConfig({
  ...shared,
  integrations: placeKit(mermaidKit(), [
    expressiveCode({ shiki: { langs: [mermaidGrammar] } }),
    mdx(),
  ]),
});
