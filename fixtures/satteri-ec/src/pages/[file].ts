import { feedImagePath } from '@merfolk-js/astro-mermaid-kit/feed';
// A list the site keeps of its published diagrams and their older image URLs.
import published from '../published-diagrams.json';

// Writes dist/_redirects. A page file named `_redirects.ts` would be skipped, as Astro ignores
// files whose names start with `_`; a parameter can still name the output that way.
export const getStaticPaths = () => [{ params: { file: '_redirects' } }];

export const GET = () =>
  new Response(
    published.map(({ from, source }) => `${from} ${feedImagePath(source)} 301\n`).join(''),
  );
