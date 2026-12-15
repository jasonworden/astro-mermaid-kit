import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { kitOptions, placeKit, shared } from '../shared/fixture-config';

// The unified (remark) processor with Shiki, and smartypants left on.
export default defineConfig({
  ...shared,
  markdown: { processor: unified() },
  integrations: placeKit(mermaidKit(kitOptions()), [mdx()]),
});
