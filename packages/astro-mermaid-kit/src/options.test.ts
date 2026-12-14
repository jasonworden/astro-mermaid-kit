import { describe, expect, it } from 'vitest';
import { mermaidInitConfig, resolveOptions } from './options.js';
import type { SiteEnv } from './options.js';
import { resolvePalette } from './palettes/index.js';
import { themeVariables } from './palettes/theme-variables.js';

const plain: SiteEnv = { highlighter: 'none', starlight: false };

describe('resolveOptions', () => {
  it('applies the documented defaults', () => {
    expect(resolveOptions({}, plain)).toEqual({
      palette: resolvePalette('neutral'),
      darkSelector: "html[data-theme='dark']",
      captions: true,
      lightbox: true,
      sourceView: 'plain',
      figureClasses: [],
      validate: false,
      feed: { mode: 'image', format: 'png', scale: 2 },
      mermaidConfig: {},
      autoRegister: true,
    });
  });

  it('resolves a palette option through resolvePalette', () => {
    expect(resolveOptions({ palette: 'rose-teal' }, plain).palette).toEqual(
      resolvePalette('rose-teal'),
    );
  });

  it.each([
    ['expressive-code', 'expressive-code'],
    ['shiki', 'shiki'],
    ['none', 'plain'],
  ] as const)('turns sourceView auto into the %s site highlighter', (highlighter, expected) => {
    const env: SiteEnv = { highlighter, starlight: false };
    expect(resolveOptions({ sourceView: 'auto' }, env).sourceView).toBe(expected);
  });

  it('keeps an explicit sourceView and false', () => {
    expect(resolveOptions({ sourceView: 'shiki' }, plain).sourceView).toBe('shiki');
    expect(resolveOptions({ sourceView: 'expressive-code' }, plain).sourceView).toBe(
      'expressive-code',
    );
    expect(resolveOptions({ sourceView: false }, plain).sourceView).toBe(false);
  });

  it('adds not-content under Starlight and the user figureClass', () => {
    const starlight: SiteEnv = { highlighter: 'expressive-code', starlight: true };
    expect(resolveOptions({}, starlight).figureClasses).toEqual(['not-content']);
    expect(resolveOptions({ figureClass: 'not-prose' }, plain).figureClasses).toEqual([
      'not-prose',
    ]);
    expect(resolveOptions({ figureClass: 'not-prose' }, starlight).figureClasses).toEqual([
      'not-content',
      'not-prose',
    ]);
  });

  it('splits a figureClass with several classes and drops duplicates', () => {
    const starlight: SiteEnv = { highlighter: 'none', starlight: true };
    expect(
      resolveOptions({ figureClass: 'not-prose  not-content' }, starlight).figureClasses,
    ).toEqual(['not-content', 'not-prose']);
  });

  it('expands validate shorthand', () => {
    expect(resolveOptions({ validate: 'mermaid-lint' }, plain).validate).toEqual({
      onInvalid: 'code-block',
    });
    expect(resolveOptions({ validate: { onInvalid: 'error' } }, plain).validate).toEqual({
      onInvalid: 'error',
    });
    expect(resolveOptions({ validate: false }, plain).validate).toBe(false);
  });

  it('fills the feed defaults and honours false', () => {
    expect(resolveOptions({ feed: false }, plain).feed).toBe(false);
    expect(resolveOptions({ feed: { mode: 'link' } }, plain).feed).toEqual({
      mode: 'link',
      format: 'png',
      scale: 2,
    });
    expect(resolveOptions({ feed: { format: 'svg', scale: 3 } }, plain).feed).toEqual({
      mode: 'image',
      format: 'svg',
      scale: 3,
    });
  });

  it('keeps autoRegister false', () => {
    expect(resolveOptions({ autoRegister: false }, plain).autoRegister).toBe(false);
  });

  it('rejects a darkSelector that cannot match the root element', () => {
    expect(() => resolveOptions({ darkSelector: '.dark body' }, plain)).toThrow(/darkSelector/);
    expect(() => resolveOptions({ darkSelector: 'html > body' }, plain)).toThrow(/darkSelector/);
    expect(() => resolveOptions({ darkSelector: 'html, body' }, plain)).toThrow(/darkSelector/);
    expect(() => resolveOptions({ darkSelector: '  ' }, plain)).toThrow(/darkSelector/);
  });

  it.each(['html.dark', ':root[data-theme="dark"]', "html[data-theme='dark']"])(
    'accepts the darkSelector %s',
    (darkSelector) => {
      expect(resolveOptions({ darkSelector }, plain).darkSelector).toBe(darkSelector);
    },
  );
});

describe('mermaidInitConfig', () => {
  // The starter's strings (src/scripts/mermaid/theme.ts).
  const FONT_FAMILY =
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  const THEME_CSS = 'text, tspan, span, p { font-weight: 500; }';

  it('pins the Mermaid 11 look and the starter strings', () => {
    const resolved = resolveOptions({}, plain);
    const config = mermaidInitConfig(resolved, 'light');
    expect(config).toMatchObject({
      layout: 'dagre',
      look: 'classic',
      theme: 'base',
      startOnLoad: false,
      flowchart: {
        wrappingWidth: 200,
        minNodeWidth: 0,
        subGraphTitleMargin: { top: 4, bottom: 16 },
      },
      themeCSS: THEME_CSS,
      fontFamily: FONT_FAMILY,
    });
    expect(config.flowchart).toEqual({
      wrappingWidth: 200,
      minNodeWidth: 0,
      subGraphTitleMargin: { top: 4, bottom: 16 },
    });
  });

  it("turns off Mermaid's error picture, so a diagram that fails can show its source", () => {
    const resolved = resolveOptions({}, plain);
    expect(mermaidInitConfig(resolved, 'light')).toMatchObject({ suppressErrorRendering: true });
    expect(mermaidInitConfig(resolved, 'dark')).toMatchObject({ suppressErrorRendering: true });
  });

  it('builds themeVariables from the palette for the mode', () => {
    const resolved = resolveOptions({}, plain);
    expect(mermaidInitConfig(resolved, 'light').themeVariables).toEqual(
      themeVariables(resolved.palette.light, 'light'),
    );
    expect(mermaidInitConfig(resolved, 'dark').themeVariables).toEqual(
      themeVariables(resolved.palette.dark, 'dark'),
    );
  });

  it('deep-merges the user mermaidConfig, changing only the given leaves', () => {
    const base = resolveOptions({}, plain);
    const user = resolveOptions(
      {
        mermaidConfig: {
          flowchart: { wrappingWidth: 300 },
          themeVariables: { lineColor: '#000000' },
        },
      },
      plain,
    );
    const before = mermaidInitConfig(base, 'light');
    const after = mermaidInitConfig(user, 'light');
    expect(after.flowchart).toEqual({
      wrappingWidth: 300,
      minNodeWidth: 0,
      subGraphTitleMargin: { top: 4, bottom: 16 },
    });
    expect(after.themeVariables).toEqual({
      ...(before.themeVariables as object),
      lineColor: '#000000',
    });
    expect({
      ...after,
      flowchart: before.flowchart,
      themeVariables: before.themeVariables,
    }).toEqual(before);
  });

  it('does not mutate the resolved options', () => {
    const resolved = resolveOptions(
      { mermaidConfig: { flowchart: { wrappingWidth: 300 } } },
      plain,
    );
    const snapshot = structuredClone(resolved);
    mermaidInitConfig(resolved, 'dark');
    expect(resolved).toEqual(snapshot);
  });
});
