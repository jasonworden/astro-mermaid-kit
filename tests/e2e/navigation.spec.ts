import { collectErrors, expect, expectDiagramsRendered, test } from './helpers.js';

test('a view-transition link draws the next page’s diagram', async ({ page, fixture }) => {
  test.skip(fixture.name !== 'satteri-shiki', 'Only satteri-shiki adds <ClientRouter />.');
  const errors = collectErrors(page);

  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  // Set on the window, so it survives only if the router swaps the page instead of loading it.
  await page.evaluate(() => Object.assign(window, { notReloaded: true }));

  await page.getByRole('link', { name: 'Sequence diagram' }).click();
  await expect(page).toHaveURL(/\/sequence-diagram\/$/);
  await expectDiagramsRendered(page);
  await expect(page.locator('pre.mermaid > svg')).toHaveAttribute(
    'aria-roledescription',
    'sequence',
  );
  expect(await page.evaluate(() => 'notReloaded' in window)).toBe(true);

  // The new page's diagram gets the lightbox too.
  await page.locator('.mermaid-enlarge').first().click();
  await expect(page.getByRole('dialog').locator('svg').first()).toBeVisible();
  expect(errors).toEqual([]);
});
