---
title: Components
description: Use the MermaidDiagram component for diagrams in .astro files.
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

## Source view

The source view follows `sourceView`:

- Highlighted (the default): Astro's `<Code>` with the kit's grammar and the fixed `github-dark`
  theme, on Expressive Code sites too, because a component cannot hand its code to Expressive Code.
- `plain` (what `'auto'` picks with `syntaxHighlight: false`): an unhighlighted `pre > code`, as in
  the Markdown figure.
- `false`: no source view.

## `compressHTML`

Astro 7's default `compressHTML: 'jsx'` removes whitespace at line breaks, which flattens the
diagram source in `.astro` files. Sites that use `<MermaidDiagram>` need:

```ts
import { defineConfig } from 'astro/config';

export default defineConfig({ compressHTML: true });
```

`<MermaidDiagram>` logs one warning per build, the first time it renders while `compressHTML` is
`'jsx'`. Sites that never use it get no warning.
