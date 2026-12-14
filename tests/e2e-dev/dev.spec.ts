import { expect, test } from '@playwright/test';

// In `astro dev`, on the first load: the diagram draws, Enlarge opens it, and the kit logs no
// error. /assets/ uses the layout with <MermaidAssets />, which emits the runtime only when it
// is not injected, so one page covers both projects.
test('a diagram draws on the first load in astro dev and Enlarge opens it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('[astro-mermaid-kit]')) {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/assets/');
  // Generous: the first request in dev compiles Mermaid's modules.
  await expect(page.locator('pre.mermaid > svg')).toBeVisible({ timeout: 60_000 });
  const enlarge = page.locator('.mermaid-enlarge');
  await expect(enlarge).toBeVisible();
  await enlarge.click();
  await expect(page.getByRole('dialog').locator('svg').first()).toBeVisible();
  expect(errors).toEqual([]);
});
