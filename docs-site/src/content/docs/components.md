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

It emits the same figure as a Markdown fence, with the same options: palette, captions, lightbox,
and the rest.

## Source view

Its source view always uses Astro's `<Code>` with the kit's grammar and the `github-dark` theme, on
Expressive Code sites too, because a component cannot hand its code to Expressive Code.

## `compressHTML`

Astro 7's default `compressHTML: 'jsx'` removes whitespace at line breaks, which flattens the
diagram source in `.astro` files. Sites that use `<MermaidDiagram>` need:

```ts
import { defineConfig } from 'astro/config';

export default defineConfig({ compressHTML: true });
```

The integration logs a warning while `compressHTML` is `'jsx'`.
