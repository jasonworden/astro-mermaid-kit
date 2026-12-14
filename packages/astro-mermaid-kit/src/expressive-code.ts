// How `<MermaidDiagram>` reaches Expressive Code's `<Code>` component without the package
// importing `astro-expressive-code`, which a Shiki site does not have installed.
//
// The component imports a virtual module. On a site whose source view is `expressive-code` the
// module re-exports `Code` from `astro-expressive-code/components`, resolved from the site and
// not from the kit: under pnpm the kit cannot see the site's packages. On every other site the
// module exports `undefined` and names no package.

/** What `MermaidDiagram.astro` imports. */
export const EXPRESSIVE_CODE_MODULE = 'virtual:astro-mermaid-kit/expressive-code';
const RESOLVED = `\0${EXPRESSIVE_CODE_MODULE}`;

const COMPONENTS = 'astro-expressive-code/components';
/** Starlight's components entry, which re-exports `Code` from `astro-expressive-code`. */
const STARLIGHT_COMPONENTS = '@astrojs/starlight/components';

export interface ExpressiveCodeModuleOptions {
  /** Whether the site's resolved source view is `expressive-code`. */
  enabled: boolean;
  /** The site's root folder, as a path. */
  root: string;
}

type Resolve = (source: string, importer: string) => Promise<{ id: string } | null>;

/**
 * The part of a Vite plugin this one uses. Written out here because `vite` is Astro's
 * dependency, not the kit's, so its types cannot be imported.
 */
export interface ExpressiveCodeModulePlugin {
  name: string;
  resolveId(id: string): string | undefined;
  load(this: { resolve: Resolve }, id: string): Promise<string | undefined>;
}

/**
 * The file `astro-expressive-code/components` resolves to: from the site's root, where a site
 * that lists the integration has it, or else from Starlight, which depends on it. A Starlight
 * site need not depend on it itself, and under pnpm it then cannot resolve it from its root.
 */
export async function resolveExpressiveCodeComponents(
  resolve: Resolve,
  root: string,
): Promise<string> {
  // Any file name in the root: only its folder matters to the resolver.
  const site = `${root.replace(/[\\/]+$/, '')}/astro.config.mjs`;
  const direct = await resolve(COMPONENTS, site);
  if (direct) return direct.id;
  const starlight = await resolve(STARLIGHT_COMPONENTS, site);
  const viaStarlight = starlight && (await resolve(COMPONENTS, starlight.id));
  if (viaStarlight) return viaStarlight.id;
  throw new Error(
    "astro-mermaid-kit: the source view is set to 'expressive-code', but " +
      'astro-expressive-code was not found from the site or through Starlight. Install ' +
      "astro-expressive-code, or set sourceView to 'shiki' in mermaidKit().",
  );
}

/** The Vite plugin that serves the virtual module. */
export function expressiveCodeModule(
  options: ExpressiveCodeModuleOptions,
): ExpressiveCodeModulePlugin {
  return {
    name: 'astro-mermaid-kit:expressive-code',
    resolveId(id) {
      return id === EXPRESSIVE_CODE_MODULE ? RESOLVED : undefined;
    },
    async load(id) {
      if (id !== RESOLVED) return undefined;
      if (!options.enabled) return 'export const Code = undefined;';
      const file = await resolveExpressiveCodeComponents(
        (source, importer) => this.resolve(source, importer),
        options.root,
      );
      return `export { Code } from ${JSON.stringify(file)};`;
    },
  };
}
