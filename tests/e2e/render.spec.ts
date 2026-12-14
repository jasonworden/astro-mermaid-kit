import { DIAGRAM_ROUTES, sourceOf } from '../build-output/fixtures.js';
import { collectErrors, expect, expectDiagramsRendered, test } from './helpers.js';

/** Every page with diagrams that should all draw: the content pages, the component page and MDX. */
const ROUTES = [...DIAGRAM_ROUTES, 'nested', 'component', 'mdx-page', 'written-caption'];

for (const route of ROUTES) {
  test(`${route} draws every diagram without a console error`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/${route}/`);
    await expectDiagramsRendered(page);
    expect(errors).toEqual([]);
  });
}

test('the broken diagram fails on its own page only', async ({ page, fixture }) => {
  const errors = collectErrors(page);
  await page.goto('/broken/');

  if (fixture.validate) {
    // Validation left it as a highlighted code block, so there is nothing to draw.
    await expect(page.locator('pre[data-language="mermaid"]').first()).toContainText('A -->');
    await expect(page.locator('pre.mermaid')).toHaveCount(0);
    expect(errors).toEqual([]);
    return;
  }

  // The kit names the failure, and the diagram keeps its source text in place of a drawing.
  await expect
    .poll(() => errors.filter((error) => error.startsWith('[astro-mermaid-kit]')))
    .toHaveLength(1);
  const diagram = page.locator('pre.mermaid');
  await expect(diagram).toBeVisible();
  await expect(diagram.locator('svg')).toHaveCount(0);
  expect(await diagram.textContent()).toBe(sourceOf('broken'));
  // The other diagram pages are unaffected: the tests above draw each of them cleanly.
});
