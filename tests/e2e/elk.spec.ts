import { collectErrors, expect, expectDiagramsRendered, test } from './helpers.js';

// /elk-frontmatter/: one diagram that asks for the ELK layout in its own frontmatter config, on
// a site that keeps the kit's pinned `dagre`. tests/build-output/elk.test.ts covers ELK for a
// whole site, through `mermaidConfig`.
const ELK_CHUNK = /\/_astro\/elk[-.][^/]*\.js/;

/** The first node's colours, as computed. */
const nodeColours = () => {
  const style = getComputedStyle(document.querySelector('pre.mermaid > svg .node rect')!);
  return { fill: style.fill, stroke: style.stroke };
};

test('a diagram that asks for ELK in its frontmatter draws with it, in the palette', async ({
  page,
}) => {
  const errors = collectErrors(page);
  const chunks: string[] = [];
  page.on('request', (request) => {
    if (ELK_CHUNK.test(request.url())) chunks.push(request.url());
  });

  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  // No diagram here asks for it, so the page never downloads the ELK chunk.
  expect(chunks).toEqual([]);
  const dagre = await page.evaluate(nodeColours);

  await page.goto('/elk-frontmatter/');
  await expectDiagramsRendered(page);
  expect(chunks.length).toBeGreaterThan(0);
  expect(await page.evaluate(nodeColours)).toEqual(dagre);
  // Five edges, all drawn.
  await expect(page.locator('pre.mermaid > svg path.flowchart-link')).toHaveCount(5);
  expect(errors).toEqual([]);
});
