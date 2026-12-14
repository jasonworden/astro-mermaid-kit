# Changelog

All notable changes to `astro-mermaid-kit` are listed here. The package is on 0.x, so a minor
release may change options or markup.

## Unreleased

The first release, 0.1.0.

- `mermaidKit()`, an Astro 7 integration that turns each `mermaid` fence in Markdown and MDX into a
  figure with a caption, an Enlarge button and a source view. It works on the Sätteri and unified
  processors, before Shiki or Expressive Code, whatever the order of `integrations`.
- Two palettes, `neutral` (default) and `rose-teal`, with per-role overrides for light and dark,
  checked at config time, and written as `--mermaid-*` CSS custom properties.
- `darkSelector`: diagrams are drawn again when the page switches between light and dark.
- `<MermaidDiagram>` for `.astro` files, with the same markup as a fence.
- `mermaidGrammar`, Shiki's Mermaid grammar with `timeline` and other missing diagram types.
- Feeds: `feedHtml()` and `feedFigure()` swap figures for an image, the source, both, or a link.
  Images are drawn after the build with Playwright's Chromium when it is installed; without it,
  feeds show the source.
- Opt-in validation with `@mermaid-lint/core`: an invalid fence stays a code block with a warning,
  or fails the build.
- `satteriMermaid()` and `remarkMermaid` for manual setup, and `astro-mermaid-kit/styles.css`.

Changes after the trial migrations of three sites:

- Feed alt text and `link`-mode text name the diagram in words with the right article ("A sequence
  diagram", "An XY chart"), not by its keyword ("A sequenceDiagram").
- `feedImagePath(source, { format? })` from `astro-mermaid-kit/feed` gives the path a diagram's
  feed image is served at, under the site's base, for site code such as redirects from older image
  URLs. It replaces the `diagramImagePath` export, which needed the kit's internal resolved
  options.
- The warnings the kit gives while a page renders (no Playwright Chromium for feed images,
  `compressHTML: 'jsx'` with `<MermaidDiagram>`) start on a line of their own instead of on the
  end of Astro's line for the route.
- `resolveMermaidConfig(options, mode)` from the main entry returns the whole Mermaid config the kit
  draws with in one mode, and `astro-mermaid-kit/palettes` exports `themeVariables(palette, mode)`,
  so a page that draws diagrams itself, such as a playground, can match the site's figures. Both
  run in the browser.
- `inject` option and `<MermaidAssets />`: a site can turn off the stylesheet or the runtime the
  integration adds to every page, then add them only to the layouts that need them, or import
  `astro-mermaid-kit/styles.css` into its own cascade layer. The default, `true`, is unchanged.
- `<MermaidDiagram>` takes optional `caption`, `sourceView` and `lightbox` props that leave that
  part out of one diagram. They cannot turn on a part the site config turned off. A diagram without
  an Enlarge button, from the prop or from `lightbox: false`, no longer shows the zoom-in cursor.
- The stylesheet no longer restyles an Expressive Code source view (its rules apply only to the
  kit's own plain or Shiki block), keeps mermaid-lightbox's gutter under a figure with no caption,
  and leaves the caption keyword's box and the caption link's hover underline to the site.
- Validation warnings give the fence's line in the file, frontmatter included, for `.md` and `.mdx`
  on both processors. A content collection's `.md` file used to give the line in its body.
- `astro-mermaid-kit/mermaid-config`, a browser-safe entry with `resolveMermaidConfig()`,
  `themeVariables()` and the palette helpers, for a playground's client code. It loads nothing from
  Node and none of the integration. The main entry keeps `resolveMermaidConfig()` for Node.
