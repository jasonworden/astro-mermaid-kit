// Console warnings the kit gives once per process, which for `astro build` is once per build.
// Not public API: the tests reset them from here.

const given = new Set<string>();

/** Logs `message` with `console.warn` the first time `key` is seen. */
export function warnOnce(key: string, message: string): void {
  if (given.has(key)) return;
  given.add(key);
  console.warn(`[astro-mermaid-kit] ${message}`);
}

/** For tests: lets every warning be given again. */
export function resetWarnings(): void {
  given.clear();
}

/**
 * Warns, once, that `compressHTML: 'jsx'` flattens the diagram source `<MermaidDiagram>`
 * writes. Called by the component, so a site that never uses it never sees the warning.
 */
export function warnAboutCompressHtml(compressHTML: boolean | 'jsx' | undefined): void {
  if (compressHTML !== 'jsx') return;
  warnOnce(
    'compressHTML',
    "compressHTML: 'jsx' removes whitespace at line breaks, which flattens the diagram " +
      'source <MermaidDiagram> writes. Set compressHTML: true in astro.config.',
  );
}
