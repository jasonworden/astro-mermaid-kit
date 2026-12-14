import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';
import { placeKit, shared } from '../shared/fixture-config';

// Astro's defaults: the Sätteri processor and Shiki.
export default defineConfig({
  ...shared,
  integrations: placeKit(mermaidKit(), [mdx()]),
});
