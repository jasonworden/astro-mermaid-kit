import { neutral } from '@merfolk-js/astro-mermaid-kit/palettes';
import { expect, expectDiagramsRendered, rgb, setMode, test } from './helpers.js';

test('switching mode redraws the diagram in that mode’s palette', async ({ page, fixture }) => {
  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  // The first node, `A[Start]`, is a rect filled with the palette's `node` colour.
  const node = page.locator('pre.mermaid > svg g.node rect').first();
  await expect(node).toHaveCSS('fill', rgb(neutral.light.node));

  await setMode(page, fixture, 'dark');
  await expect(node).toHaveCSS('fill', rgb(neutral.dark.node));

  await setMode(page, fixture, 'light');
  await expect(node).toHaveCSS('fill', rgb(neutral.light.node));
});
