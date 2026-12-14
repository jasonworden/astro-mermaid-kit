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
  langs: ['mermaid'],
  validate: false,
  feed: { mode: 'image', format: 'png', scale: 2 },
  mermaidConfig: {},
  iconPacks: [],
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

Type: `boolean | { mermaidLink?: boolean; types?: Record<string, { label?, before?, after?, article?, labelArticle?, docUrl? }> }`.
Default: `true`.

Adds "A flowchart in Mermaid" under each diagram, with links to the Mermaid docs. The links open in a
new tab with `rel="noreferrer noopener"`. The keyword is inline `code` in a dotted box. That rule
has no specificity, so any rule of your site's for inline code, or for `.mermaid-caption code`,
wins over it. An object turns captions on and words them: see
[Caption wording](#caption-wording) below.

### Caption wording

Captions are generated from a table of diagram types: for each keyword, a spoken label (the Enlarge
button's name and the feed's alt text), words around the keyword, an article and a docs link. Pass
an object as `captions` to reword a type, add one, or drop the trailing " in Mermaid":

```ts
mermaidKit({
  captions: {
    // "A flowchart" instead of "A flowchart in Mermaid".
    mermaidLink: false,
    types: {
      // Reword a built-in type: only the fields given change.
      kanban: { label: 'task board', before: 'task ', after: '' },
      // Add a type Mermaid may add later, before the kit knows it.
      wardley: {
        label: 'Wardley map',
        after: ' map',
        docUrl: 'https://mermaid.js.org/syntax/wardley.html',
      },
    },
  },
});
```

- Keys match a diagram's first keyword as the built-in table does: case-insensitive, and only
  the part before the first `-` counts. `xychart` covers `xychart-beta`; `my-chart` would be the
  key `my`. Two keys that come to the same type (`Kanban` and `kanban`, or `xychart` and
  `xychart-beta`) are an error, and so is a key with a space or any of `( { : ;`, which a
  diagram's keyword can never have.
- The built-in keys are `flowchart`, `graph`, `sequencediagram`, `classdiagram`, `statediagram`,
  `erdiagram`, `journey`, `gantt`, `pie`, `quadrantchart`, `requirementdiagram`, `gitgraph`,
  `c4context`, `c4container`, `c4component`, `c4dynamic`, `c4deployment`, `mindmap`, `timeline`,
  `zenuml`, `sankey`, `xychart`, `block`, `packet`, `kanban`, `architecture`, `radar` and
  `treemap`. Each is its own entry: rewording `flowchart` leaves `graph TD` diagrams as they
  were, and each `c4…` keyword is reworded separately.
- For a built-in key, only the fields you give change. Only a new type needs a `label`; leaving
  it out of a key that is not built in is an error that says so.
- `before` and `after` are the words around the keyword. `article` is the caption's `'A'` or
  `'An'`; left out, it is chosen from the first word (the new `before`, or the keyword).
  `labelArticle` is the `'A'` or `'An'` before the `label` in the feed's alt text and `link`-mode
  text; left out, it is chosen from the label's first letter. The Enlarge button reads
  "Enlarge <label>", with no article. `docUrl`, an absolute http(s) URL, defaults to the kit's
  link for a built-in type and to Mermaid's syntax reference for a new one.
- Any other field, and any malformed value, fails when the config loads, with an
  `astro-mermaid-kit: captions…` error.
- The wording is per diagram type, for the whole site; a caption is never written per diagram.

## `lightbox`

Type: `boolean`. Default: `true`.

The Enlarge button and dialog, from
[`mermaid-lightbox`](https://www.npmjs.com/package/mermaid-lightbox). `false` also turns off the source view,
which only the lightbox's `</>` button shows.

## `sourceView`

Type: `'auto' | 'shiki' | 'expressive-code' | false`. Default: `'auto'`.

The highlighted source behind the `</>` button. `'auto'` picks Expressive Code when
`astro-expressive-code` or Starlight is listed in `integrations`. Otherwise it picks Shiki, or plain
text with `syntaxHighlight: false`. It is always off with `lightbox: false`: only the lightbox's
`</>` button shows it.

## `figureClass`

Type: `string`. Default: none.

Extra classes for the figure and the caption, such as `not-prose` on a Tailwind Typography site.
Under Starlight the kit adds `not-content` itself.

## `langs`

Type: `string[]`. Default: `['mermaid']`.

The fence languages that become figures. The list replaces the default, so keep `'mermaid'` in it
unless you want those fences left alone:

```ts
mermaidKit({ langs: ['mermaid', 'mmd'] });
```

- `['mermaid', 'mmd']` draws a fence in either language.
- `['mmd']` draws only `mmd` fences. A `mermaid` fence stays a highlighted code block, which is a
  way to show a diagram's source without drawing it.

A name is matched exactly, case included, against the first word after the backticks. The list
needs at least one name, and each must be a non-empty string without whitespace; anything else
fails when the config loads. Whatever the fence's language, the figure is the same, and its source
view is highlighted as Mermaid.

On a Shiki site the kit registers the other names as aliases of its Mermaid grammar, so a fence
that [validation](../validation/) leaves as a code block is still highlighted. On an Expressive
Code site, add them as aliases where you register the grammar:
`{ ...mermaidGrammar, aliases: ['mmd', 'diagram'] }`. Shiki already knows `mmd`.

## `validate`

Type: `false | 'mermaid-lint' | { onInvalid: 'code-block' | 'error' }`. Default: `false`.

See [Validation](../validation/).

## `feed`

Type: `false | { mode?, format?, scale?, onUnavailable? }`. Default:
`{ mode: 'image', format: 'png', scale: 2, onUnavailable: 'source' }`.

See [Feeds](../feeds/). `scale` is the device pixel ratio PNGs are drawn at.

`onUnavailable` is what the image modes do when Playwright or its Chromium is missing. `'source'`
puts the diagram source in the feed and logs one warning. `'error'` fails the build; choose it when
the site depends on the images, for example a blog whose feed readers expect them.

## `mermaidConfig`

Type: Mermaid config object. Default: `{}`.

Deep-merged over the kit's pinned defaults (below). Objects merge. Arrays and other values replace.

## `iconPacks`

Type: `Array<{ name: string; url: string } | { name: string; icons: IconifyJSON }>`. Default: `[]`.

Icon sets in [Iconify JSON](https://iconify.design/docs/types/iconify-json.html), for
[architecture diagrams](https://mermaid.js.org/syntax/architecture.html) and
[flowchart icon shapes](https://mermaid.js.org/syntax/flowchart.html#icon-shape). A pack's `name` is
the prefix diagrams use: with a pack named `logos`, `service db(logos:postgresql)[Database]` draws
the PostgreSQL logo. The runtime registers the packs with Mermaid before the first diagram on a page
draws, and only on a page with a diagram. Feed images are drawn by the same runtime, so they show
the same icons as the page.

- `{ name, icons }`: the icon set itself. It needs no request. Use it for a site that shows a
  handful of icons: take only those icons from an `@iconify-json/*` package at build time (below).
- `{ name, url }`: the browser fetches the set's JSON the first time a diagram on the page uses one
  of its icons, once per page. The URL is fetched as written, so a path from the domain root
  includes the site's `base`. A whole set is large: `@iconify-json/logos` is 8.7 MB of JSON.

Packs are sent to the browser as data, so a `loader` function is refused when the config loads.
Each `name` must be an Iconify prefix (lowercase letters, digits and single hyphens) and appear
once; each pack has exactly one of `url` (an http(s) URL or a path) and `icons` (with at least one
icon); any other key throws.

Inline icons travel in the runtime's config. With `inject: true` (the default) that config is part
of the script every page loads, diagrams or not; with `<MermaidAssets />` it is only on the pages
that include it. Keep an inline pack to the icons the site uses.

### Taking a few icons from an icon set

Install the set and Iconify's utilities as dev dependencies:

```sh
pnpm add -D @iconify-json/logos @iconify/utils
```

Then pick the icons in `astro.config.ts`. `getIcons()` leaves out a name the set does not have, so
check that every one was found:

```ts
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { getIcons } from '@iconify/utils';
import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';

// Read, not imported: Astro bundles its config, and an import would inline the whole set.
const require = createRequire(import.meta.url);
const logos = JSON.parse(readFileSync(require.resolve('@iconify-json/logos/icons.json'), 'utf8'));

const names = ['astro-icon', 'cloudflare-icon', 'github-actions'];
const icons = getIcons(logos, names);
const missing = names.filter((name) => !icons?.icons[name]);
if (!icons || missing.length) throw new Error(`not in @iconify-json/logos: ${missing.join(', ')}`);

export default defineConfig({
  integrations: [mermaidKit({ iconPacks: [{ name: 'logos', icons }] })],
});
```

Only those icons reach the browser, in the runtime's config. [Icônes](https://icones.js.org/) lists
every set and icon name.

### When an icon does not draw

A pack that fails to load logs one error starting with `[astro-mermaid-kit] Icon pack`, and its
icons draw as Mermaid's blue "?" placeholder. Other icons and diagrams still draw. While drawing
feed images, the same error fails the build, so a feed never shows placeholders. An icon name that
is not in its pack also draws as the placeholder, without a kit error, so check names against the
set.

### Icons in light and dark mode

The palette does not colour icons. Full-colour logo sets such as `logos` look the same in both
modes, and a dark mark (Astro's rocket, GitHub's Octocat) can vanish on a dark page. Check each
icon in both modes, and choose a variant that reads on both backgrounds. The kit does not recolour
brand logos.

Monochrome sets such as `simple-icons` draw with `currentColor`, which inside a figure is the
colour of the text around the diagram, so they follow the mode. The [Gallery](../gallery/#architecture-with-icons) mixes the
two: full-colour `logos` icons, and Astro's mark from `simple-icons`, because `logos:astro-icon` is
a dark rocket that vanishes on a dark page.

## `autoRegister`

Type: `boolean`. Default: `true`.

`false` leaves the Markdown plugin for you to add. See [Manual setup](../manual-setup/).

## `inject`

Type: `boolean | { styles?: boolean; palette?: boolean; runtime?: boolean }`. Default: `true`.

What the integration adds to every page: `styles`, the stylesheet; `palette`, the palette's custom
properties; and `runtime`, the browser script. Each is `true` unless set, and `false` turns all
three off. Turn off `styles` to import the stylesheet into your own cascade layer; turn off all
three to keep diagram assets off pages without diagrams, and add the palette and the runtime back
with `<MermaidAssets />`. Any other value, or a sub-key that is not a boolean, throws. See
[Where the assets go](../components/#where-the-assets-go).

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
