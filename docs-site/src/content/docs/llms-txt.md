---
title: llms.txt
description: Stop each diagram from showing up twice in llms.txt files and other text versions of a page.
---

If your site makes text versions of its pages, such as `llms.txt` files for AI tools, each diagram
shows up in them twice. This page shows how to keep one copy.

## Why it happens

The kit puts each diagram in the page twice:

- `pre.mermaid`: the copy the browser draws the diagram from.
- `.mermaid-source`: a hidden copy of the source, shown by the figure's source button.

A tool that turns HTML into text reads both. The output then has the same source twice, first as a
plain code block, then as a `mermaid` code block:

````md
```
flowchart LR
  A --> B
```

```mermaid
flowchart LR
  A --> B
```
````

The fix is to have the tool skip `pre.mermaid`. The `mermaid` code block from `.mermaid-source` is
the one to keep.

## starlight-llms-txt

[starlight-llms-txt](https://delucis.github.io/starlight-llms-txt/) is a Starlight plugin that
writes `llms.txt`, `llms-full.txt` and `llms-small.txt`. Its `customSelectors.all` option lists
elements to leave out. Add `pre.mermaid` to it:

```ts
// astro.config.mjs
starlight({
  plugins: [starlightLlmsTxt({ customSelectors: { all: ['pre.mermaid'] } })],
});
```

Each diagram then comes out once, as a `mermaid` code block. Tested with starlight-llms-txt 0.12.

- Write `pre.mermaid` alone. The plugin checks each element on its own, without its parents, so
  `.mermaid-figure > pre.mermaid` fails the build with "Expected selector without nesting".
- With the kit's `lightbox: false` there is no `.mermaid-source`, so this setting leaves diagrams out
  of the text altogether.

## Other tools

Any other tool that turns pages into text needs the same fix: leave out `pre.mermaid` and keep
`.mermaid-source`.
