import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { mermaidGrammar } from '@merfolk-js/astro-mermaid-kit/grammar';
import { placeKit, shared, starlightExpressiveCode } from '../shared/fixture-config';
import { fixtureIconPacks } from '../shared/icon-packs';

// Starlight on the unified processor, with validation on.
export default defineConfig({
  ...shared,
  markdown: { processor: unified() },
  integrations: placeKit(mermaidKit({ validate: 'mermaid-lint', iconPacks: fixtureIconPacks() }), [
    starlight({
      title: 'starlight-unified',
      expressiveCode: starlightExpressiveCode({ shiki: { langs: [mermaidGrammar] } }),
    }),
  ]),
});
