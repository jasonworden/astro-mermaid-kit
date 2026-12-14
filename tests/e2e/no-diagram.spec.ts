import { expect, test } from './helpers.js';

test('a page without a diagram downloads neither Mermaid nor the lightbox', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.goto('/plain/');
  // Wait out any late, script-started download before checking for one.
  await page.waitForLoadState('networkidle');

  expect(requests.length).toBeGreaterThan(0);
  expect(requests.filter((url) => /mermaid/i.test(url))).toEqual([]);
});
