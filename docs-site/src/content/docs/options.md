---
title: Options
description: Every option of mermaidKit(), with its type and default.
sidebar:
  order: 2
---

`mermaidKit()` takes one optional object. These are the defaults:

```ts
mermaidKit({
  palette: 'neutral',
  darkSelector: "html[data-theme='dark']",
  captions: true,
  lightbox: true,
  sourceView: 'auto',
  figureClass: undefined,
  validate: false,
  feed: { mode: 'image', format: 'png', scale: 2 },
  mermaidConfig: {},
  autoRegister: true,
  inject: true,
});
```

## `palette`

Type: `'neutral' | 'rose-teal'`, or `{ preset?, light?, dark? }`. Default: `'neutral'`.

See [Palettes](../palettes/). The palette is checked when the config loads: every colour must be
six-digit hex, and `series` must hold eight distinct colours.

## `darkSelector`

Type: CSS selector. Default: `html[data-theme='dark']`.

The selector is matched against `<html>` itself, so outside quotes and attribute brackets it cannot
hold a space, `>`, `+`, `~` or a comma. `html.dark` and `html[data-theme='dark']` work. `body.dark`
and `html .dark` do not. Diagrams are drawn again when `<html>` starts or stops matching. Starlight
uses the default.

## `captions`

Type: `boolean`. Default: `true`.

Adds "A flowchart in Mermaid" under each diagram, with links to the Mermaid docs. The links open in a
new tab with `rel="noreferrer noopener"`. The keyword is inline `code`, so it takes your site's own inline code style:
style `.mermaid-caption code` to change it.

## `lightbox`

Type: `boolean`. Default: `true`.

The Enlarge button and dialog, from
[`mermaid-lightbox`](https://www.npmjs.com/package/mermaid-lightbox).

## `sourceView`

Type: `'auto' | 'shiki' | 'expressive-code' | false`. Default: `'auto'`.

The highlighted source behind the `</>` button. `'auto'` picks Expressive Code when
`astro-expressive-code` or Starlight is listed in `integrations`. Otherwise it picks Shiki, or plain
text with `syntaxHighlight: false`.

## `figureClass`

Type: `string`. Default: none.

Extra classes for the figure and the caption, such as `not-prose` on a Tailwind Typography site.
Under Starlight the kit adds `not-content` itself.

## `validate`

Type: `false | 'mermaid-lint' | { onInvalid: 'code-block' | 'error' }`. Default: `false`.

See [Validation](../validation/).

## `feed`

Type: `false | { mode?, format?, scale? }`. Default: `{ mode: 'image', format: 'png', scale: 2 }`.

See [Feeds](../feeds/). `scale` is the device pixel ratio PNGs are drawn at.

## `mermaidConfig`

Type: Mermaid config object. Default: `{}`.

Deep-merged over the kit's pinned defaults (below). Objects merge. Arrays and other values replace.

## `autoRegister`

Type: `boolean`. Default: `true`.

`false` leaves the Markdown plugin for you to add. See [Manual setup](../manual-setup/).

## `inject`

Type: `boolean | { styles?: boolean; runtime?: boolean }`. Default: `true`.

What the integration adds to every page: `styles`, the stylesheet with the palette's custom
properties, and `runtime`, the browser script. `false` turns both off. Turn one off to keep diagram
assets off pages without diagrams, or to import the stylesheet into your own cascade layer, and add
it back with `<MermaidAssets />`. See [Where the assets go](../components/#where-the-assets-go).

## Pinned Mermaid settings

The kit pins these Mermaid settings, because Mermaid 12 changed them and the palettes were tuned for
the old ones:

- `layout: 'dagre'` and `look: 'classic'`
- `flowchart: { wrappingWidth: 200, minNodeWidth: 0, subGraphTitleMargin: { top: 4, bottom: 16 } }`
- `theme: 'base'`
- a system sans-serif font stack
- `themeCSS` that sets label weight to 500

It also pins `startOnLoad: false` and `suppressErrorRendering: true`. `mermaidConfig` can override
any of them. `mermaidConfig.themeVariables` is merged over the palette's.

## When a diagram fails

A diagram that fails to draw in the browser keeps its source visible, and the console logs an error
starting with `[astro-mermaid-kit]`. The other diagrams on the page still draw.
