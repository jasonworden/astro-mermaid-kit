import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';
import { mermaidGrammar } from 'astro-mermaid-kit/grammar';
import { placeKit, shared } from '../shared/fixture-config';
import { fixtureIconPacks } from '../shared/icon-packs';

// Starlight on the unified processor, with validation on.
export default defineConfig({
  ...shared,
  markdown: { processor: unified() },
  integrations: placeKit(mermaidKit({ validate: 'mermaid-lint', iconPacks: fixtureIconPacks() }), [
    starlight({
      title: 'starlight-unified',
      expressiveCode: { shiki: { langs: [mermaidGrammar] } },
    }),
  ]),
});
