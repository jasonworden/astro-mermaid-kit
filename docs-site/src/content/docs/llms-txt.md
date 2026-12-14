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

A tool that turns the built HTML into text reads both, so the source comes out twice. For example:

````md
flowchart LR
A\[Start\] --> B{Ready?}

```mermaid
flowchart LR
  A[Start] --> B{Ready?}
```
````

## The fix

Tell the tool to leave out `pre.mermaid`. Most tools have an option that takes CSS selectors to
skip. The `.mermaid-source` copy stays, and comes out as a code block.

Tools that read your Markdown files rather than the built HTML never see either copy, and need no
fix.

## Astro

[astro-llms-md](https://www.npmjs.com/package/astro-llms-md) writes `llms.txt` and `llms-full.txt`
from the built HTML. Add `pre.mermaid` to its `excludeSelectors`:

```ts
// astro.config.mjs
import llms from 'astro-llms-md';

export default defineConfig({
  integrations: [llms({ excludeSelectors: ['pre.mermaid'] })],
});
```

Each diagram then comes out once, as a code block without a language. Tested with astro-llms-md
3.0.

## Starlight

[starlight-llms-txt](https://delucis.github.io/starlight-llms-txt/) is a Starlight plugin that writes
`llms.txt`, `llms-full.txt` and `llms-small.txt`. Add `pre.mermaid` to its `customSelectors.all`:

```ts
// astro.config.mjs
starlight({
  plugins: [starlightLlmsTxt({ customSelectors: { all: ['pre.mermaid'] } })],
});
```

Each diagram then comes out once, as a `mermaid` code block. Tested with starlight-llms-txt 0.12.

- Write `pre.mermaid` alone. The plugin checks each element on its own, without its parents, so
  `.mermaid-figure > pre.mermaid` fails the build with "Expected selector without nesting".

## With the source view off

With the kit's `lightbox: false` there is no `.mermaid-source`, so leaving out `pre.mermaid` leaves
diagrams out of the text altogether. Keep `pre.mermaid` in that case: each diagram then comes out
once, from the drawn copy.
