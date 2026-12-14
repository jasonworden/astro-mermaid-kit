import { expect, expectDiagramsRendered, test } from './helpers.js';

// /layout/: a diagram given `width="240" align="left"`, one given `width="20rem"`, and one given
// `align="right"`, each as a fence and as <MermaidDiagram>.
for (const id of ['markdown', 'component']) {
  test(`a figure keeps to its width and its side (${id})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/layout/');
    await expectDiagramsRendered(page);

    const boxes = await page.evaluate((section) => {
      const rect = (element: Element) => {
        const { left, right, width } = element.getBoundingClientRect();
        return { left, right, width };
      };
      const container = document.getElementById(section)!;
      return {
        container: rect(container),
        rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
        figures: [...container.querySelectorAll('div.mermaid-figure')].map((figure) => ({
          figure: rect(figure),
          svg: rect(figure.querySelector('pre.mermaid > svg')!),
          caption: rect(figure.nextElementSibling!),
          captionAlign: getComputedStyle(figure.nextElementSibling!).textAlign,
        })),
      };
    }, id);

    const { container, rem } = boxes;
    const [left, centred, right] = boxes.figures;
    const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1.5);

    // width="240" align="left": at most 240px, against the left edge, caption with it.
    expect(left!.figure.width).toBeLessThanOrEqual(240.5);
    expect(left!.svg.width).toBeLessThanOrEqual(240.5);
    near(left!.figure.left, container.left);
    near(left!.svg.left, left!.figure.left);
    near(left!.caption.left, container.left);
    expect(left!.captionAlign).toBe('left');

    // width="20rem": at most 20rem, centred in the container.
    expect(centred!.figure.width).toBeLessThanOrEqual(20 * rem + 0.5);
    near(centred!.figure.left - container.left, container.right - centred!.figure.right);
    expect(centred!.captionAlign).toBe('center');

    // align="right": the figure keeps the full width, and the diagram sits at its right edge.
    near(right!.figure.width, container.width);
    near(right!.svg.right, right!.figure.right);
    expect(right!.svg.left - right!.figure.left).toBeGreaterThan(50);
    expect(right!.captionAlign).toBe('right');
  });
}
