import type { Locator, Page } from '@playwright/test';
import { neutral } from '@merfolk-js/astro-mermaid-kit/palettes';
import { collectErrors, expect, expectDiagramsRendered, rgb, setMode, test } from './helpers.js';

// The one spec the Firefox and WebKit projects run, on a Shiki and an Expressive Code fixture;
// the Chromium projects run it too, with everything else. It covers what a browser can get
// wrong on its own: drawing, the redraw on a mode change, the dialog, the icons (CSS masks) and
// where the stylesheet puts the caption.

/** The size of a button's `::before` icon and the image that draws it, a mask or a background. */
function icon(button: Locator) {
  return button.evaluate((element) => {
    const before = getComputedStyle(element, '::before');
    const image = ['mask-image', '-webkit-mask-image', 'background-image']
      .map((property) => before.getPropertyValue(property))
      .find((value) => value !== '' && value !== 'none');
    return {
      width: Number.parseFloat(before.width),
      height: Number.parseFloat(before.height),
      image: image ?? 'none',
    };
  });
}

async function expectIcon(button: Locator, size: number) {
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box!.width).toBeGreaterThan(0);
  expect(box!.height).toBeGreaterThan(0);
  const drawn = await icon(button);
  expect(drawn).toMatchObject({ width: size, height: size });
  expect(drawn.image).toMatch(/^url\(/);
}

/**
 * Makes the page's stylesheets what a browser without `:has()` reads: every rule with `:has()`
 * in its selector is gone, and the rules in `@supports not selector(:has(*))` apply. No current
 * browser lacks `:has()`, so this stands in for Firefox before 121.
 */
function dropHasSupport(page: Page) {
  return page.evaluate(() => {
    let fallbacks = 0;
    const visit = (parent: CSSStyleSheet | CSSGroupingRule) => {
      for (let i = parent.cssRules.length - 1; i >= 0; i--) {
        const rule = parent.cssRules[i]!;
        if (
          rule instanceof CSSSupportsRule &&
          /not\s+selector\(\s*:has\(/.test(rule.conditionText)
        ) {
          const inner = [...rule.cssRules].map((child) => child.cssText);
          parent.deleteRule(i);
          inner.forEach((text, offset) => parent.insertRule(text, i + offset));
          fallbacks += inner.length;
        } else if (rule instanceof CSSStyleRule && rule.selectorText.includes(':has(')) {
          parent.deleteRule(i);
        } else if (rule instanceof CSSGroupingRule) {
          visit(rule);
        }
      }
    };
    for (const sheet of document.styleSheets) visit(sheet);
    return fallbacks;
  });
}

test('a diagram draws without a console error', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  expect(errors).toEqual([]);
});

test('a mode change redraws the diagram in the other palette', async ({ page, fixture }) => {
  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  const node = page.locator('pre.mermaid > svg g.node rect').first();
  await expect(node).toHaveCSS('fill', rgb(neutral.light.node));
  await setMode(page, fixture, 'dark');
  await expect(node).toHaveCSS('fill', rgb(neutral.dark.node));
});

test('Enlarge opens the dialog, its close button closes it, and the icons are drawn', async ({
  page,
}) => {
  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  const figure = page.locator('.mermaid-figure').first();
  const enlarge = figure.locator('.mermaid-enlarge');
  // 1rem icons in the figure's buttons, 1.125rem in the dialog's.
  await expectIcon(enlarge, 16);
  await expectIcon(figure.locator('.mermaid-source-toggle'), 16);

  await enlarge.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('svg').first()).toBeVisible();
  const close = dialog.locator('.mermaid-lightbox-close');
  await expectIcon(close, 18);

  await close.click();
  await expect(dialog).toBeHidden();
});

test('the caption sits centred, 0.5rem under the diagram and below the figure', async ({
  page,
}) => {
  await page.goto('/flowchart/');
  await expectDiagramsRendered(page);
  const figure = page.locator('.mermaid-figure').first();
  await expect(figure).toHaveCSS('padding-bottom', '0px');
  const boxes = await figure.evaluate((element) => {
    const box = (target: Element) => {
      const { top, bottom, left, right } = target.getBoundingClientRect();
      return { top, bottom, centre: (left + right) / 2 };
    };
    const caption = element.nextElementSibling!;
    return {
      matches: caption.matches('p.mermaid-caption'),
      textAlign: getComputedStyle(caption).textAlign,
      figure: box(element),
      diagram: box(element.querySelector('pre.mermaid')!),
      caption: box(caption),
    };
  });
  expect(boxes).toMatchObject({ matches: true, textAlign: 'center' });
  expect(Math.round(boxes.caption.top - boxes.diagram.bottom)).toBe(8);
  expect(boxes.caption.top).toBeGreaterThanOrEqual(boxes.figure.bottom);
  expect(Math.abs(boxes.caption.centre - boxes.figure.centre)).toBeLessThanOrEqual(1);
});

test('without :has() every figure is styled as one with a caption and Enlarge', async ({
  page,
}) => {
  await page.goto('/component/');
  await expectDiagramsRendered(page);
  const look = () =>
    page.evaluate(() => {
      const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
      const gap = (figure: Element) =>
        Math.round(
          figure.nextElementSibling!.getBoundingClientRect().top -
            figure.querySelector('pre.mermaid')!.getBoundingClientRect().bottom,
        );
      return {
        captioned: {
          paddingBottom: style('#flowchart .mermaid-figure').paddingBottom,
          cursor: style('#flowchart pre.mermaid').cursor,
          sourceMarginBottom: style('#flowchart .mermaid-source').marginBottom,
          captionGap: gap(document.querySelector('#flowchart .mermaid-figure')!),
        },
        noCaption: {
          paddingBottom: style('#no-caption .mermaid-figure').paddingBottom,
          sourceMarginBottom: style('#no-caption .mermaid-source').marginBottom,
        },
        noLightbox: { cursor: style('#no-lightbox pre.mermaid').cursor },
      };
    });

  // A figure with a caption and Enlarge looks the same with :has() and without it.
  const captioned = {
    paddingBottom: '0px',
    cursor: 'zoom-in',
    sourceMarginBottom: '8px',
    captionGap: 8,
  };
  expect(await look()).toEqual({
    captioned,
    // mermaid-lightbox's gutter, 2.5rem, stays under a figure with no caption.
    noCaption: { paddingBottom: '40px', sourceMarginBottom: '0px' },
    noLightbox: { cursor: 'auto' },
  });

  // The kit's fallback rules. A site's minifier may merge some of the four.
  expect(await dropHasSupport(page)).toBeGreaterThan(0);
  expect(await look()).toEqual({
    captioned,
    noCaption: { paddingBottom: '0px', sourceMarginBottom: '8px' },
    noLightbox: { cursor: 'zoom-in' },
  });
});
