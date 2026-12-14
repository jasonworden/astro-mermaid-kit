# astro-mermaid-kit

[![ci](https://github.com/jasonworden/astro-mermaid-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/jasonworden/astro-mermaid-kit/actions/workflows/ci.yml)

An Astro integration that turns `mermaid` code fences into captioned, themed, enlargeable figures,
and gives RSS feeds an image of each diagram.

The package and its documentation are in
[`packages/astro-mermaid-kit`](packages/astro-mermaid-kit/README.md).

This repository also holds:

- `fixtures/`: five Astro sites the tests build, one per Markdown processor and highlighter.
- `tests/`: build-output tests (Vitest) and browser tests (Playwright) that run on the fixtures.
- `docs/`: the design and the implementation plan.

To work on it, see [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in
[CHANGELOG.md](CHANGELOG.md).

MIT licence.
