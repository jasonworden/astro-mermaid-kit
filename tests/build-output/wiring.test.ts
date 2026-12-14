import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('the integration replaces a mermaid fence on the default pipeline', () => {
  const html = readFileSync('fixtures/satteri-shiki/dist/index.html', 'utf8');
  expect(html).toContain('<pre class="mermaid"');
  expect(html).not.toContain('astro-code');
});
