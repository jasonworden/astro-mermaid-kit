import type { AstroIntegration, AstroUserConfig } from 'astro';

/**
 * The integrations, with `mermaidKit()` first or last as `MERMAID_KIT_ORDER` says (`first`
 * when unset). The build-output tests build some fixtures both ways and compare.
 */
export function placeKit(kit: AstroIntegration, others: AstroIntegration[]): AstroIntegration[] {
  return process.env.MERMAID_KIT_ORDER === 'last' ? [...others, kit] : [kit, ...others];
}

/**
 * Settings every fixture shares: lossless HTML, `outDir` from `MERMAID_KIT_OUT` and `cacheDir`
 * from `MERMAID_KIT_CACHE` when set. A test that builds a fixture while another test builds it
 * too gives each build its own cache, where the kit keeps its state and feed manifest.
 */
export const shared: AstroUserConfig = {
  compressHTML: true,
  ...(process.env.MERMAID_KIT_OUT ? { outDir: process.env.MERMAID_KIT_OUT } : {}),
  ...(process.env.MERMAID_KIT_CACHE ? { cacheDir: process.env.MERMAID_KIT_CACHE } : {}),
};
