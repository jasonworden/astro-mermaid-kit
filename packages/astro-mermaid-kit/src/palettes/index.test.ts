import { describe, expect, it } from 'vitest';

import * as palettes from './index.js';
import { PRESETS, checkPalette, neutral, resolvePalette, roseTeal } from './index.js';
import { themeVariables } from './theme-variables.js';

describe.each(Object.entries(PRESETS))('%s', (_name, pair) => {
  it.each(['light', 'dark'] as const)('%s uses six-digit hex colours throughout', (mode) => {
    for (const [role, value] of Object.entries(pair[mode])) {
      for (const colour of [value].flat()) expect(colour, role).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it.each(['light', 'dark'] as const)('%s has eight different series colours', (mode) => {
    expect(pair[mode].series).toHaveLength(8);
    expect(new Set(pair[mode].series).size).toBe(8);
  });

  it.each(['light', 'dark'] as const)('%s passes the starter checks', (mode) => {
    const failures = checkPalette(pair[mode]).filter(
      (f) => f.check.startsWith('text on') || f.check === 'clusterTitle on cluster',
    );
    expect(failures).toEqual([]);
  });
});

it('keeps rose-teal dark surfaces dark, under the light text', () => {
  const { node, done, critical, note, rowOdd, rowEven, band, bandAlt } = roseTeal.dark;
  for (const colour of [node, done, critical, note, rowOdd, rowEven, band, bandAlt]) {
    expect(colour).toMatch(/^#[1-4][0-9a-f]{5}$/);
  }
});

it('neutral passes every check', () => {
  expect(checkPalette(neutral.light)).toEqual([]);
  expect(checkPalette(neutral.dark)).toEqual([]);
});

it('reports failing checks with their ratios', () => {
  const failures = checkPalette({ ...neutral.light, text: '#f0f0f0' });
  expect(failures.length).toBeGreaterThan(0);
  expect(failures[0]).toMatchObject({ check: 'text on page', needed: 4.5 });
  expect(failures[0]?.ratio).toBeLessThan(4.5);
});

it('resolves presets and overrides', () => {
  expect(resolvePalette()).toEqual(neutral);
  expect(resolvePalette('rose-teal')).toEqual(roseTeal);
  const p = resolvePalette({ preset: 'rose-teal', dark: { page: '#000000' } });
  expect(p.dark.page).toBe('#000000');
  expect(p.dark.text).toBe(roseTeal.dark.text);
  expect(p.light).toEqual(roseTeal.light);
});

it('does not let a resolved palette change the preset', () => {
  (resolvePalette('neutral').light.series as string[]).push('#000000');
  expect(neutral.light.series).toHaveLength(8);
});

it('rejects bad palettes', () => {
  expect(() => resolvePalette({ light: { text: 'oklch(50% 0 0)' } })).toThrow(/palette/);
  expect(() => resolvePalette({ light: { series: ['#111111'] } })).toThrow(/eight/);
  expect(() => resolvePalette('nope' as never)).toThrow(/palette/);
  expect(() => resolvePalette({ preset: 'nope' as never })).toThrow(/palette/);
});

it('prefixes errors with the package name', () => {
  expect(() => resolvePalette({ dark: { line: 'red' } })).toThrow(/^astro-mermaid-kit: palette/);
});

// rose-teal's colours are fixed (astro.mermaidlint.com uses them), so the
// checks added after it was written record what it fails instead of changing it.
it('rose-teal known exceptions', () => {
  expect(checkPalette(roseTeal.light).map((f) => f.check)).toEqual([
    'onSeries on series 2',
    'onSeries on series 5',
    'doneBorder on page',
  ]);
  expect(checkPalette(roseTeal.dark)).toEqual([]);
});

it('exports themeVariables, the theme variables the kit gives Mermaid', () => {
  expect(palettes.themeVariables).toBe(themeVariables);
  expect(palettes.themeVariables(roseTeal.dark, 'dark')).toMatchObject({
    darkMode: true,
    primaryColor: roseTeal.dark.node,
  });
});
