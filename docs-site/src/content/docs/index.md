---
title: astro-mermaid-kit
description: Mermaid diagrams for Astro, from plain code fences.
template: splash
hero:
  tagline: Write a mermaid code fence. Get a figure with a caption, an Enlarge button and a source view.
  actions:
    - text: Get started
      link: /getting-started/
      icon: right-arrow
    - text: See every diagram type
      link: /gallery/
      variant: minimal
---

This site is built with the kit. Every diagram on it is a plain `mermaid` fence, drawn in the
browser in the page's light or dark colours.

```mermaid
flowchart LR
  A[Write a fence] --> B[Build] --> C[Read the diagram]
```

Each figure has a caption naming the diagram type, an Enlarge button that opens the diagram in a
dialog, and a button that shows the highlighted source. For RSS feeds, a helper swaps each figure
for a PNG or SVG drawn at build time.

The package is at 0.1.0 and stays on 0.x while its options and markup settle, so options may change
in a minor release.
