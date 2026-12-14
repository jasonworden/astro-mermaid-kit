---
title: llms.txt
description: Keep each diagram from coming out twice in llms.txt files and other text versions of a page.
---

Each diagram is in the page twice: drawn from `pre.mermaid`, and as highlighted source in the
hidden source view (`.mermaid-source`). A tool that turns a page's HTML back into text sees both,
so without a fix each diagram comes out twice: once as a fence with no language, once as a
`mermaid` fence.

## starlight-llms-txt

With [starlight-llms-txt](https://delucis.github.io/starlight-llms-txt/), drop the drawn copy and
keep the source view, which comes out as a `mermaid` fence:

```ts
// astro.config.mjs, in Starlight's plugins
starlightLlmsTxt({ customSelectors: { all: ['pre.mermaid'] } });
```

- Use `pre.mermaid` alone. The plugin tests its selectors one element at a time, so
  `.mermaid-figure > pre.mermaid` fails the build with "Expected selector without nesting".
- With `lightbox: false` there is no source view, so this selector leaves the diagram out
  altogether.

Tested with starlight-llms-txt 0.12.

## Other tools

For another HTML-to-text tool, do the same: remove `pre.mermaid` and keep `.mermaid-source`.
