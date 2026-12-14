import type { AstroConfig, AstroIntegration, AstroIntegrationLogger } from 'astro';
import { remarkMermaid } from './adapters/remark.js';
import { satteriMermaid } from './adapters/satteri.js';
import type { AdapterOptions, InvalidFenceInfo } from './adapters/satteri.js';
import type { ClientConfig } from './client/index.js';
import { renderFeedImages } from './feed/render.js';
import { mermaidGrammar } from './grammar.js';
import { mermaidInitConfig, resolveOptions } from './options.js';
import type { MermaidKitOptions, ResolvedOptions, SiteEnv } from './options.js';
import { initState, paletteCssPath, resetManifest } from './state.js';
import { createValidator } from './validate.js';

/** Integrations that bring Expressive Code. Starlight adds it inside its own setup hook. */
const EXPRESSIVE_CODE_INTEGRATIONS = new Set(['astro-expressive-code', '@astrojs/starlight']);

function detectSite(config: AstroConfig): SiteEnv {
  const names = new Set(config.integrations.map((integration) => integration.name));
  const expressiveCode = [...EXPRESSIVE_CODE_INTEGRATIONS].some((name) => names.has(name));
  return {
    highlighter: expressiveCode
      ? 'expressive-code'
      : config.markdown.syntaxHighlight === false
        ? 'none'
        : 'shiki',
    starlight: names.has('@astrojs/starlight'),
  };
}

function describeFence(info: InvalidFenceInfo): string {
  if (info.file === undefined) return info.line === undefined ? 'a file' : `line ${info.line}`;
  return info.line === undefined ? info.file : `${info.file}:${info.line}`;
}

/**
 * Adds the kit's plugin first in the site's Markdown processor. The renderer reads these
 * arrays when it is created, after this hook, so adding to them here takes effect. Keep the
 * reference: do not replace the options object.
 */
function registerPlugin(
  config: AstroConfig,
  adapterOptions: Partial<AdapterOptions>,
  logger: AstroIntegrationLogger,
): void {
  const processor = config.markdown.processor as
    { name: string; options?: Record<string, unknown[] | undefined> } | undefined;
  const options = processor?.options;
  if (processor?.name === 'satteri' && options) {
    (options.mdastPlugins ??= []).unshift(satteriMermaid(adapterOptions));
  } else if (processor?.name === 'unified' && options) {
    (options.remarkPlugins ??= []).unshift([remarkMermaid, adapterOptions]);
  } else {
    logger.error(
      `the Markdown processor "${processor?.name ?? 'none'}" is not supported, so mermaid ` +
        'fences are not turned into figures. Add the plugin by hand: satteriMermaid() from ' +
        'astro-mermaid-kit/satteri or remarkMermaid from astro-mermaid-kit/remark.',
    );
  }
}

function clientConfig(resolved: ResolvedOptions): ClientConfig {
  return {
    darkSelector: resolved.darkSelector,
    lightbox: resolved.lightbox,
    light: mermaidInitConfig(resolved, 'light'),
    dark: mermaidInitConfig(resolved, 'dark'),
  };
}

export function mermaidKit(options: MermaidKitOptions = {}): AstroIntegration {
  return {
    name: 'astro-mermaid-kit',
    hooks: {
      'astro:config:setup': async ({ config, updateConfig, injectScript, logger }) => {
        const site = detectSite(config);
        const resolved = resolveOptions(options, site);
        initState(config.cacheDir, resolved, { base: config.base });

        if (config.compressHTML === 'jsx') {
          logger.warn(
            "compressHTML: 'jsx' removes whitespace at line breaks, which flattens diagram " +
              'source in <MermaidDiagram>. Set compressHTML: true in astro.config.',
          );
        }

        if (resolved.autoRegister) {
          const adapterOptions: Partial<AdapterOptions> = {
            captions: resolved.captions,
            lightbox: resolved.lightbox,
            sourceView: resolved.sourceView,
            figureClasses: resolved.figureClasses,
            validate: resolved.validate,
            onInvalid: (info) =>
              logger.warn(
                `invalid mermaid diagram in ${describeFence(info)}; left as a code block`,
              ),
          };
          // Fails here, at config time, with the install command when the peer is missing.
          if (resolved.validate !== false) adapterOptions.isValid = await createValidator();
          registerPlugin(config, adapterOptions, logger);
        }

        if (site.highlighter === 'shiki') {
          updateConfig({ markdown: { shikiConfig: { langs: [mermaidGrammar] } } });
        }

        injectScript(
          'page',
          `import { start } from 'astro-mermaid-kit/client';\n` +
            `start(${JSON.stringify(clientConfig(resolved))});`,
        );
        // In the page's CSS before any script runs: the Enlarge button must be hidden
        // before Mermaid draws.
        injectScript(
          'page-ssr',
          `import 'astro-mermaid-kit/styles.css';\nimport ${JSON.stringify(paletteCssPath())};`,
        );
      },
      'astro:build:start': () => {
        resetManifest();
      },
      // The feed route ran during prerendering and recorded the images it links to.
      'astro:build:done': async ({ dir, logger }) => {
        await renderFeedImages({ dir, logger });
      },
    },
  };
}
