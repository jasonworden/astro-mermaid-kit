import type { AstroIntegration, AstroUserConfig } from 'astro';

/**
 * The integrations, with `mermaidKit()` first or last as `MERMAID_KIT_ORDER` says (`first`
 * when unset). The build-output tests build some fixtures both ways and compare.
 */
export function placeKit(kit: AstroIntegration, others: AstroIntegration[]): AstroIntegration[] {
  return process.env.MERMAID_KIT_ORDER === 'last' ? [...others, kit] : [kit, ...others];
}

/** Settings every fixture shares: lossless HTML, and `outDir` from `MERMAID_KIT_OUT` when set. */
export const shared: AstroUserConfig = {
  compressHTML: true,
  ...(process.env.MERMAID_KIT_OUT ? { outDir: process.env.MERMAID_KIT_OUT } : {}),
};
