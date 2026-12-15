# astro-mermaid-kit

[![ci](https://github.com/merfolk-js/astro-mermaid-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/merfolk-js/astro-mermaid-kit/actions/workflows/ci.yml)

An Astro integration that turns `mermaid` code fences into captioned, themed, enlargeable figures,
and gives RSS feeds an image of each diagram.

Documentation: <https://astro.merfolkjs.com>. The package and its README are in
[`packages/astro-mermaid-kit`](packages/astro-mermaid-kit/README.md).

This repository also holds:

- `docs-site/`: the documentation site, a Starlight site built with the kit.

- `fixtures/`: five Astro sites the tests build, one per Markdown processor and highlighter.
- `tests/`: build-output tests (Vitest) and browser tests (Playwright) that run on the fixtures.
- `docs/`: the design and the implementation plan.

To work on it, see [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in
[CHANGELOG.md](CHANGELOG.md).

MIT licence.
