// What `<MermaidAssets>` writes into a page: the parts the integration was told not to inject
// that cannot come from a static file, because they are made from the site's config.
import { clientConfig } from './options.js';
import { paletteCss } from './palettes/css.js';
import { readState } from './state.js';

export interface MermaidAssetsParts {
  /** The palette's custom properties, for an inline `<style>`. Set when styles are not injected. */
  paletteCss?: string;
  /** The runtime's config as JSON, for the component's script. Set when it is not injected. */
  clientConfigJson?: string;
}

/**
 * The parts `<MermaidAssets>` emits, escaped so they cannot close the element they are
 * written into. Empty when the integration injects both.
 */
export function mermaidAssets(): MermaidAssetsParts {
  const { options } = readState();
  const parts: MermaidAssetsParts = {};
  if (!options.inject.styles) {
    // `<` is only valid in CSS inside a string, where `\3c ` means the same.
    parts.paletteCss = paletteCss(options.palette, options.darkSelector).replaceAll('<', '\\3c ');
  }
  if (!options.inject.runtime) {
    parts.clientConfigJson = JSON.stringify(clientConfig(options)).replaceAll('<', '\\u003c');
  }
  return parts;
}
