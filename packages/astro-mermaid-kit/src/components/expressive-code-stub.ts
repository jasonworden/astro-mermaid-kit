// What `MermaidDiagram.astro` imports for Expressive Code's `<Code>` component. As written, it
// has none: this is what a Shiki site gets, and what a site without `mermaidKit()` in its
// integrations gets, so the component still loads there and reports the missing integration
// itself. On a site that runs Expressive Code, the integration's Vite plugin
// (`src/expressive-code.ts`) serves a module in place of this file that re-exports the real
// component. The kit never imports `astro-expressive-code` by name.
export const Code: ((props: Record<string, unknown>) => unknown) | undefined = undefined;
