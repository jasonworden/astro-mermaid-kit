import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { mermaidGrammar } from '@merfolk-js/astro-mermaid-kit/grammar';
import { placeKit, shared, starlightExpressiveCode } from '../shared/fixture-config';
import { fixtureIconPacks } from '../shared/icon-packs';

// Starlight on Astro's default Sätteri processor, with validation on.
export default defineConfig({
  ...shared,
  integrations: placeKit(mermaidKit({ validate: 'mermaid-lint', iconPacks: fixtureIconPacks() }), [
    starlight({
      title: 'starlight-satteri',
      expressiveCode: starlightExpressiveCode({ shiki: { langs: [mermaidGrammar] } }),
    }),
  ]),
});
