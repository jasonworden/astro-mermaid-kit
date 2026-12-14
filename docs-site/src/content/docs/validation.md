---
title: Validation
description: Check each diagram at build time and keep broken ones out of the page.
sidebar:
  order: 5
---

By default the kit draws whatever a fence holds, and a broken diagram fails in the browser. With
`validate`, the build checks each fence first.

## Turn it on

With `validate: 'mermaid-lint'`, the build checks each fence with
[`@mermaid-lint/core`](https://www.npmjs.com/package/@mermaid-lint/core), which asks mermaid.js
whether it parses:

```bash
pnpm add -D @mermaid-lint/core
```

```ts
mermaidKit({ validate: 'mermaid-lint' });
```

## What happens to a bad fence

A fence that fails stays an ordinary code block, and the build logs a warning with the file and
line. For example, this fence is missing the target of its arrow:

````md
```mermaid
flowchart LR
  A -->
```
````

With validation on, that fence is shown as a plain code block and the build warns. The other
diagrams on the page are drawn as usual. This site leaves validation off, so the fence above is
shown as text here, not run.

`validate: { onInvalid: 'error' }` fails the build instead.

```ts
mermaidKit({ validate: { onInvalid: 'error' } });
```

If `@mermaid-lint/core` is not installed, the build stops when the config loads and names the install
command.

## Known limitation

The line number in the warning counts from the start of the Markdown body, after the frontmatter,
not from the top of the file.
