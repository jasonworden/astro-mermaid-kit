import type { Page } from '@playwright/test';
import type { Fixture } from '../build-output/fixtures.js';
import { expect, expectDiagramsRendered, setMode, test } from './helpers.js';

// On an Expressive Code site, <MermaidDiagram>'s source panel is rendered by Expressive Code, so
// it changes with the site's theme as a Markdown fence's panel does. On a Shiki site the panel
// has one fixed theme, so there is nothing to follow.
test.beforeEach(({ fixture }) => {
  test.skip(fixture.highlighter !== 'expressive-code', 'Expressive Code sites only');
});

type Mode = 'light' | 'dark';

/**
 * The page with `<MermaidDiagram>` that is styled as the site's own pages are. On Starlight that
 * is a Starlight page: /component/ uses the shared layout, which lacks the custom properties
 * Starlight's Expressive Code colours are made of.
 */
const componentPage = (fixture: Fixture) =>
  fixture.starlight ? '/starlight-component/' : '/component/';

/**
 * Switches the theme the way a visitor does. Starlight's Expressive Code follows the theme
 * select; plain Expressive Code follows the system colour scheme.
 */
async function switchTo(page: Page, fixture: Fixture, mode: Mode): Promise<void> {
  if (fixture.starlight) await setMode(page, fixture, mode);
  else await page.emulateMedia({ colorScheme: mode });
}

/** Opens the first figure's source panel and returns its colours as the browser computed them. */
async function panelColours(page: Page, figure: string) {
  const source = page.locator(`${figure} .mermaid-source`).first();
  if (await source.isHidden()) {
    await page.locator(`${figure} .mermaid-source-toggle`).first().click();
  }
  await expect(source).toBeVisible();
  const colour = (selector: string, property: 'color' | 'backgroundColor') =>
    source
      .locator(selector)
      .first()
      .evaluate((element, name) => getComputedStyle(element)[name], property);
  return {
    background: await colour('.expressive-code pre', 'backgroundColor'),
    // The first token: the `flowchart` keyword.
    keyword: await colour('.ec-line span[style]', 'color'),
    frame: await colour('.expressive-code figure.frame', 'backgroundColor'),
  };
}

test('the component’s source panel follows the theme switch, as the Markdown figure’s does', async ({
  page,
  fixture,
}) => {
  // What Expressive Code gives a Markdown fence of the same source in each mode.
  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  const markdown = {} as Record<Mode, Awaited<ReturnType<typeof panelColours>>>;
  for (const mode of ['light', 'dark'] as const) {
    await switchTo(page, fixture, mode);
    markdown[mode] = await panelColours(page, 'main');
  }
  expect(markdown.dark.background).not.toBe(markdown.light.background);
  expect(markdown.dark.keyword).not.toBe(markdown.light.keyword);
  // A real colour, not the transparent a missing custom property would give.
  expect(markdown.light.background).not.toBe('rgba(0, 0, 0, 0)');

  await page.goto(componentPage(fixture));
  await expectDiagramsRendered(page);
  // Back and forth, so the first mode is checked after a switch too.
  for (const mode of ['light', 'dark', 'light'] as const) {
    await switchTo(page, fixture, mode);
    expect(await panelColours(page, '#flowchart'), `${mode} mode`).toEqual(markdown[mode]);
  }
});

test('the component’s source panel has Expressive Code’s copy button', async ({
  page,
  fixture,
}) => {
  await page.goto(componentPage(fixture));
  await expectDiagramsRendered(page);
  await page.locator('#flowchart .mermaid-source-toggle').click();
  const copy = page.locator('#flowchart .mermaid-source .expressive-code .copy button');
  await expect(copy).toBeVisible();
});
