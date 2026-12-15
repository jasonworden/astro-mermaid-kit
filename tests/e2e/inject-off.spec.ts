import { collectErrors, expect, expectDiagramsRendered, rgb, setMode, test } from './helpers.js';
import { neutral } from '@merfolk-js/astro-mermaid-kit/palettes';

// satteri-shiki built with `inject: false`. Only /assets/ has <MermaidAssets /> (twice) and the
// stylesheet; /flowchart/ has neither.

test('on the page with <MermaidAssets />, the diagram draws and Enlarge works', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/assets/');
  await expectDiagramsRendered(page);
  // Started once although the component is on the page twice: one drawing per diagram.
  await expect(page.locator('pre.mermaid > svg')).toHaveCount(1);

  const enlarge = page.locator('.mermaid-enlarge').first();
  await expect(enlarge).toBeVisible();
  await enlarge.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('svg').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(errors).toEqual([]);
});

test('the palette variables from <MermaidAssets /> follow the dark selector', async ({
  page,
  fixture,
}) => {
  await page.goto('/assets/');
  await expectDiagramsRendered(page);
  await setMode(page, fixture, 'dark');
  const node = page.locator('pre.mermaid > svg g.node rect').first();
  await expect(node).toHaveCSS('fill', rgb(neutral.dark.node));
  const caption = page.locator('p.mermaid-caption');
  await expect(caption).toHaveCSS('color', rgb(neutral.dark.line));
});

test('a page without <MermaidAssets /> loads none of the kit and draws nothing', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/flowchart/');
  await page.waitForLoadState('networkidle');
  expect(requests.filter((url) => /mermaid/i.test(url))).toEqual([]);
  await expect(page.locator('pre.mermaid > svg')).toHaveCount(0);
});
