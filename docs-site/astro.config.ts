import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { mermaidGrammar } from '@merfolk-js/astro-mermaid-kit/grammar';
import { getIcons } from '@iconify/utils';

// The Gallery's architecture diagram with icons, from two sets: full-colour logos from `logos`,
// and Astro's from `simple-icons`, which draws in the text colour so it shows in dark mode too.
// Only these icons are sent to the browser, not the whole sets (8.7 MB and 4.7 MB of JSON).
type IconifyJSON = NonNullable<ReturnType<typeof getIcons>>;

// Read from disk rather than imported: Astro bundles its config, and importing the sets would
// inline all 13 MB of JSON into that bundle, which crashed the build on Node 22.
const require = createRequire(import.meta.url);
const iconSet = (pkg: string): IconifyJSON =>
  JSON.parse(readFileSync(require.resolve(`${pkg}/icons.json`), 'utf8')) as IconifyJSON;
const logos = iconSet('@iconify-json/logos');
const simpleIcons = iconSet('@iconify-json/simple-icons');

function pick(set: IconifyJSON, names: string[]): IconifyJSON {
  const icons = getIcons(set, names);
  const missing = names.filter((name) => !icons?.icons[name]);
  if (!icons || missing.length) throw new Error(`not in ${set.prefix}: ${missing.join(', ')}`);
  return icons;
}
const iconPacks = [
  { name: 'logos', icons: pick(logos, ['cloudflare-icon', 'github-actions', 'postgresql']) },
  { name: 'simple-icons', icons: pick(simpleIcons, ['astro']) },
];

export default defineConfig({
  // The kit's `<MermaidDiagram>` needs lossless HTML; Markdown fences do not, but it keeps the
  // build free of the integration's warning.
  compressHTML: true,
  integrations: [
    mermaidKit({ validate: 'mermaid-lint', iconPacks }),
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
            'llms-txt',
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
