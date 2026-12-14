import { expect, test } from '@playwright/test';

// In `astro dev` on a Starlight site installed from the tarball: `<MermaidDiagram>` draws, its
// source panel is Expressive Code's, and nothing logs an error. Under pnpm neither the site nor
// the kit can import `astro-expressive-code` by name here, so this is the kit's Vite plugin
// finding Starlight's copy in the dev server. /starlight-component/ is a Starlight page;
// /component/ uses the fixture's own layout.
for (const path of ['/starlight-component/', '/component/']) {
  test(`<MermaidDiagram> on ${path} draws and shows its source with Expressive Code`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(path);
    const figure = page.locator('#flowchart .mermaid-figure');
    // Generous: the first request in dev compiles Mermaid's modules.
    await expect(figure.locator('pre.mermaid > svg')).toBeVisible({ timeout: 60_000 });

    const source = figure.locator('.mermaid-source');
    await expect(source).toBeHidden();
    await figure.locator('.mermaid-source-toggle').click();
    await expect(source).toBeVisible();
    const panel = source.locator('.expressive-code figure.frame pre[data-language="mermaid"]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('flowchart LR');
    await expect(panel.locator('span[style]').first()).toBeVisible();
    await expect(source.locator('.expressive-code .copy button')).toBeVisible();
    await expect(source.locator('pre.astro-code')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
}
