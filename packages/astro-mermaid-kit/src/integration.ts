import { fileURLToPath } from 'node:url';
import type { AstroConfig, AstroIntegration, AstroIntegrationLogger } from 'astro';
import { remarkMermaid } from './adapters/remark.js';
import { satteriMermaid } from './adapters/satteri.js';
import { describeFence } from './adapters/shared.js';
import type { ResolvedAdapterInput } from './adapters/shared.js';
import { expressiveCodeModule } from './expressive-code.js';
import { renderFeedImages } from './feed/render.js';
import { mermaidGrammar } from './grammar.js';
import { clientConfig, resolveOptions } from './options.js';
import type { MermaidKitOptions, SiteEnv } from './options.js';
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

/**
 * Adds the kit's plugin first in the site's Markdown processor. The renderer reads these
 * arrays when it is created, after this hook, so adding to them here takes effect. Keep the
 * reference: do not replace the options object.
 */
function registerPlugin(
  config: AstroConfig,
  adapterOptions: ResolvedAdapterInput,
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

export function mermaidKit(options: MermaidKitOptions = {}): AstroIntegration {
  return {
    name: 'astro-mermaid-kit',
    hooks: {
      'astro:config:setup': async ({ config, command, updateConfig, injectScript, logger }) => {
        const site = detectSite(config);
        const resolved = resolveOptions(options, site);
        initState(config.cacheDir, resolved, { base: config.base, command });

        if (resolved.autoRegister) {
          const adapterOptions: ResolvedAdapterInput = {
            // The wording resolved above, as is: the adapter does not resolve it again.
            captions: resolved.captions,
            captionWording: resolved.captionWording,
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

        // astro dev: Astro keeps packages that ship .astro files, the kit among them, out of
        // Vite's dependency optimiser. The runtime <MermaidAssets> loads starts inside the kit,
        // so nothing would pre-bundle Mermaid, and its CommonJS dependencies (dayjs) would reach
        // the browser unbundled and fail. Name the runtime and what it loads:
        // - the client entry, so the injected script's import is optimised at startup, not
        //   discovered on the first page load (which costs a reload);
        // - `mermaid` from the site's root, where its peer dependency is installed;
        // - mermaid-lightbox through the kit, whose dependency it is: under pnpm the site
        //   cannot resolve it directly.
        // A build ignores optimizeDeps.
        // <MermaidDiagram> imports Expressive Code's <Code> through this plugin's virtual module,
        // which names the package only when the source view is `expressive-code`.
        updateConfig({
          vite: {
            plugins: [
              expressiveCodeModule({
                enabled: resolved.sourceView === 'expressive-code',
                root: fileURLToPath(config.root),
              }),
            ],
            optimizeDeps: {
              include: [
                'astro-mermaid-kit/client',
                'mermaid',
                'astro-mermaid-kit > mermaid-lightbox',
              ],
            },
          },
        });

        if (site.highlighter === 'shiki') {
          updateConfig({ markdown: { shikiConfig: { langs: [mermaidGrammar] } } });
        }

        // With either turned off, the site adds it where it wants with <MermaidAssets />.
        if (resolved.inject.runtime) {
          injectScript(
            'page',
            `import { start } from 'astro-mermaid-kit/client';\n` +
              // `<` escaped: icon packs carry SVG markup, and Astro may inline this script.
              `start(${JSON.stringify(clientConfig(resolved)).replaceAll('<', '\\u003c')});`,
          );
        }
        // In the page's CSS before any script runs: the Enlarge button must be hidden
        // before Mermaid draws.
        const css = [
          ...(resolved.inject.styles ? [`import 'astro-mermaid-kit/styles.css';`] : []),
          ...(resolved.inject.palette ? [`import ${JSON.stringify(paletteCssPath())};`] : []),
        ];
        if (css.length) injectScript('page-ssr', css.join('\n'));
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
