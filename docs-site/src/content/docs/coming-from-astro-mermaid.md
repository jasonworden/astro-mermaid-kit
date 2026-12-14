---
title: Coming from astro-mermaid
description: Move a site from the astro-mermaid integration to astro-mermaid-kit.
sidebar:
  order: 8
---

## Steps

1. Remove `astro-mermaid` from your dependencies and its `mermaid()` call from `integrations`.
2. Add `mermaidKit()`. It can go anywhere in the list, before or after Starlight.
3. Your fences need no change.

```ts
import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';

export default defineConfig({
  integrations: [mermaidKit()],
});
```

## Option mapping

- `theme` and `autoTheme`: use `palette` and `darkSelector`. The kit always draws with Mermaid's
  `base` theme and colours it from the palette, in both modes.
- `mermaidConfig`: same name. It is merged over the kit's pinned defaults.
- `iconPacks` and the ELK layout: not supported in the first release.
- `enableLog`: no equivalent. The kit logs only errors.

See [Options](../options/) for every setting and [Palettes](../palettes/) for colours.
