---
title: Palettes
description: The two palette presets, the colour roles, and how to override them.
sidebar:
  order: 3
---

The `palette` option sets the diagram colours, for light and dark mode. The kit always draws with
Mermaid's `base` theme and colours it from the palette.

## Light and dark

Every diagram has a light and a dark palette. The dark one is used while `<html>` matches
`darkSelector` (`html[data-theme='dark']` by default, which is what Starlight sets). Diagrams are
drawn again when `<html>` starts or stops matching.

Use the theme switch in the header of this site and watch the diagram below change.

```mermaid
flowchart LR
  subgraph Palette
    A[Light] -->|switch theme| B[Dark]
    B -->|switch theme| A
  end
```

## Presets

Two presets ship in the first release:

- **`neutral`** (the default): cool grey surfaces with one indigo accent.
- **`rose-teal`**: the palette from
  [astro-mermaid-starter](https://github.com/merfolk-js/astro-mermaid-starter). Three of its
  light values are slightly darker than the starter's (two series colours and `doneBorder`), so it
  passes every contrast check.

## Roles

A palette has 27 roles per mode: `page`, `text`, `line`, `node`, `accent`, `secondary`,
`secondaryBorder`, `tertiary`, `tertiaryBorder`, `edgeLabel`, `cluster`, `clusterTitle`, `band`,
`bandAlt`, `grid`, `done`, `doneBorder`, `activeBorder`, `critical`, `criticalBorder`, `excluded`,
`today`, `note`, `rowOdd`, `rowEven`, `series` (eight colours) and `onSeries`. Every colour is
six-digit hex, because Mermaid's colour engine reads only hex.

## Override a preset

Override some roles of a preset per mode. Roles you leave out come from the preset, `neutral` when
`preset` is not given. A `series` you set replaces all eight colours.

```ts
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { definePalette } from '@merfolk-js/astro-mermaid-kit/palettes';

const palette = definePalette({
  preset: 'rose-teal',
  // Set `page` to your site's page background in that mode. It colours pie slice gaps and
  // git label backgrounds.
  dark: { page: '#0f172a' },
});

mermaidKit({ palette });
```

## Check a palette

`@merfolk-js/astro-mermaid-kit/palettes` also exports the presets (`neutral`, `roseTeal`), `resolvePalette()`,
`themeVariables()` (see [below](#drawing-a-diagram-outside-a-figure)), `contrast(a, b)` and
`checkPalette()`. `checkPalette()` checks one mode and lists the contrast
checks it fails:

```ts
import { checkPalette, roseTeal } from '@merfolk-js/astro-mermaid-kit/palettes';

checkPalette(roseTeal.light); // [{ check: 'onSeries on series 2', ratio: ..., needed: 4.5 }, ...]
```

## CSS custom properties

The palette is also written as CSS custom properties: each role as `--mermaid-<role>` in kebab case
(`--mermaid-cluster-title`), and each series colour as `--mermaid-series-0` to `--mermaid-series-7`.
The light values are set on `:root` and the dark ones under `darkSelector`, so your own CSS can use
the diagram colours.

```css
.callout {
  border-left: 4px solid var(--mermaid-accent);
}
```

## Drawing a diagram outside a figure

A page that draws a diagram with Mermaid itself, such as a live playground, can use the kit's
colours and settings, so its diagram matches the site's figures. Pass `resolveMermaidConfig()` the
same options you give `mermaidKit()`, and the colour mode. It returns the whole config the kit
passes to `mermaid.initialize()`: the pinned settings, the palette's theme variables, and your
`mermaidConfig` merged over them.

```ts
// src/mermaid-options.ts, imported by astro.config.ts and by the playground
import type { MermaidKitOptions } from '@merfolk-js/astro-mermaid-kit';

export const mermaidOptions: MermaidKitOptions = { palette: 'rose-teal' };
```

```ts
// in the playground's <script>
import mermaid from 'mermaid';
import { resolveMermaidConfig } from '@merfolk-js/astro-mermaid-kit/mermaid-config';
import { mermaidOptions } from '../mermaid-options';

const dark = document.documentElement.matches("html[data-theme='dark']");
mermaid.initialize(resolveMermaidConfig(mermaidOptions, dark ? 'dark' : 'light'));
const { svg } = await mermaid.render('preview', source);
```

In browser code, import it from `@merfolk-js/astro-mermaid-kit/mermaid-config`, as above. That entry loads
nothing from Node and none of the integration, and also exports `themeVariables()`,
`resolvePalette()`, `definePalette()`, the presets and the palette types. The main entry exports
`resolveMermaidConfig()` too, for code that runs in Node, such as `astro.config.ts`.

For the theme variables alone, `themeVariables(palette, mode)`, from either entry above or from
`@merfolk-js/astro-mermaid-kit/palettes`, turns one mode of a resolved palette into Mermaid's `themeVariables` for the `base` theme:

```ts
import { resolvePalette, themeVariables } from '@merfolk-js/astro-mermaid-kit/mermaid-config';

const variables = themeVariables(resolvePalette('rose-teal').dark, 'dark');
```
