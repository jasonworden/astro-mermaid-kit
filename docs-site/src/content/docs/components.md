---
title: Components
description: MermaidDiagram for diagrams in .astro files, and MermaidAssets for choosing which pages get the kit's assets.
sidebar:
  order: 6
---

Fences work in Markdown and MDX. In `.astro` files, use the `<MermaidDiagram>` component.

```astro
---
import { MermaidDiagram } from 'astro-mermaid-kit/components';
---

<MermaidDiagram code={`flowchart TD\n  A --> B`} />
```

It emits the same figure as a Markdown fence. These options apply to it: `palette`, `darkSelector`,
`captions`, `lightbox`, `figureClass`, `mermaidConfig` and `sourceView`. `validate` does not: the
component does not check its diagram, so a broken one fails in the browser.

The component needs a prerendered page. On a page rendered on demand it throws, because the kit's
build-time state is not there.

## Leaving a part out

Three optional props turn a part off for one diagram: `caption={false}`, `sourceView={false}` and
`lightbox={false}`. They cannot turn on a part the site config turned off. The source view is
shown only by the lightbox's `</>` button, so `lightbox={false}` leaves out the source view too.
For a bare diagram, with no caption, source view or Enlarge button, as in a demo that shows and
hides it with its own controls:

```astro
<MermaidDiagram code={code} caption={false} lightbox={false} />
```

A diagram with `lightbox={false}` does not open in the dialog when clicked either.

## Source view

The source view follows `sourceView`:

- Highlighted (the default): Astro's `<Code>` with the kit's grammar and the fixed `github-dark`
  theme, on Expressive Code sites too, because a component cannot hand its code to Expressive Code.
- `plain` (what `'auto'` picks with `syntaxHighlight: false`): an unhighlighted `pre > code`, as in
  the Markdown figure.
- `false`: no source view. `sourceView={false}` on one diagram does the same for it.

## `compressHTML`

Astro 7's default `compressHTML: 'jsx'` removes whitespace at line breaks, which flattens the
diagram source in `.astro` files. Sites that use `<MermaidDiagram>` need:

```ts
import { defineConfig } from 'astro/config';

export default defineConfig({ compressHTML: true });
```

`<MermaidDiagram>` logs one warning per build, the first time it renders while `compressHTML` is
`'jsx'`. Sites that never use it get no warning.

## Where the assets go

By default the integration adds three things to every page: the stylesheet (the kit's rules and
mermaid-lightbox's), the palette's custom properties, and the browser runtime, a small script.
Mermaid and the lightbox themselves load only on pages with a diagram. The `inject` option turns
any of them off, for two reasons:

- **Put the stylesheet in your own cascade layer**, so your CSS wins over it. Injected, it is
  unlayered, and unlayered rules beat every layered one, such as Tailwind's. Turn off `styles`
  alone and import the stylesheet into a layer; the palette and the runtime stay injected, so
  nothing else is needed:

  ```ts
  mermaidKit({ inject: { styles: false } });
  ```

  ```css
  /* your global stylesheet */
  @import 'astro-mermaid-kit/styles.css' layer(components);
  ```

- **Keep diagram assets off pages without diagrams**, such as a home page with its own CSS budget.
  Turn everything off, import the stylesheet in the layouts of pages with diagrams (or in a
  stylesheet only they load), and place `<MermaidAssets />` in those layouts:

  ```ts
  mermaidKit({ inject: false }); // styles, palette and runtime all off
  ```

  ```astro
  ---
  // src/layouts/Post.astro
  import 'astro-mermaid-kit/styles.css';
  import { MermaidAssets } from 'astro-mermaid-kit/components';
  ---

  <html>
    <head>
      <MermaidAssets />
    </head>
    <body><slot /></body>
  </html>
  ```

`inject` is `true`, `false`, or `{ styles?, palette?, runtime? }`, each `true` unless set.
`<MermaidAssets />` emits only what injection was turned off for, and nothing for `styles`, which
is yours to import:

- with `palette: false`, the palette's custom properties, as an inline `<style>`: they come from
  your config, so they cannot be a static file.
- with `runtime: false`, the browser runtime: the same script, with the same config, that the
  integration would inject. Its config is written into the page as a JSON `<script>`.

With injection on it emits nothing, and on a page that includes it twice the runtime still starts
once. It needs a prerendered page to emit anything: on a page rendered on demand it renders
nothing and logs one warning. Markdown figures are built on every page whatever `inject` says: a
figure on a page without the runtime shows its source as text.

The stylesheet `astro-mermaid-kit/styles.css` is self-contained: mermaid-lightbox's rules are
inlined in it, with the version named in a comment at the top, so your CSS pipeline has no
`@import` to resolve and your site needs no `mermaid-lightbox` dependency of its own.

A site with a strict Content Security Policy must allow the inline `<style>` and the JSON
`<script>` that `<MermaidAssets />` writes, for example with a hash or a nonce, or keep injection
on: injected assets are files.
