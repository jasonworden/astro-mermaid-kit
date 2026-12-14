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
