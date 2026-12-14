// How `<MermaidDiagram>` reaches Expressive Code's `<Code>` component without the package
// importing `astro-expressive-code`, which a Shiki site does not have installed.
//
// The component imports a real file, `components/expressive-code-stub.ts`, which exports no
// component. On a site that runs Expressive Code, this plugin serves another module in that
// file's place: one that re-exports `Code` from `astro-expressive-code/components`, resolved
// from the site and not from the kit, since under pnpm the kit cannot see the site's packages.
// On every other site the plugin does nothing and the file loads as written.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const COMPONENTS = 'astro-expressive-code/components';
/** Starlight's components entry, which re-exports `Code` from `astro-expressive-code`. */
const STARLIGHT_COMPONENTS = '@astrojs/starlight/components';

/** Vite's form of a file path: forward slashes, symlinks followed, no query. */
function moduleId(path: string): string {
  let real = path;
  try {
    real = realpathSync(path);
  } catch {
    // Not on disk: compare the path as given.
  }
  return real.replace(/\\/g, '/');
}

/**
 * The stub's file. It ships as source beside the component; from `dist/` and from `src/` alike
 * it is at `../src/components/`.
 */
export const EXPRESSIVE_CODE_STUB = moduleId(
  fileURLToPath(new URL('../src/components/expressive-code-stub.ts', import.meta.url)),
);

export interface ExpressiveCodeModuleOptions {
  /**
   * Whether to serve Expressive Code's component. Asked on each load, not when the plugin is
   * made: the integration learns whether Expressive Code runs only after every integration's
   * setup.
   */
  enabled: () => boolean;
  /** The site's root folder, as a path. */
  root: string;
  /**
   * Whether the Expressive Code that runs is the one Starlight added. Its copy is then tried
   * first: a site may also have installed another version of its own, and one version's
   * component must not meet the other's runtime.
   */
  fromStarlight: boolean;
}

type Resolve = (source: string, importer: string) => Promise<{ id: string } | null>;

/**
 * The file `astro-expressive-code/components` resolves to, from the copy of the package the
 * site runs: Starlight's own dependency when Starlight added Expressive Code, the site's
 * otherwise. A Starlight site need not depend on the package itself, and under pnpm it then
 * cannot resolve it from its root. The other place is tried second.
 */
export async function resolveExpressiveCodeComponents(
  resolve: Resolve,
  { root, fromStarlight }: Pick<ExpressiveCodeModuleOptions, 'root' | 'fromStarlight'>,
): Promise<string> {
  // Any file name in the root: only its folder matters to the resolver.
  const site = `${root.replace(/[\\/]+$/, '')}/astro.config.mjs`;
  const fromSite = () => resolve(COMPONENTS, site);
  const throughStarlight = async () => {
    const starlight = await resolve(STARLIGHT_COMPONENTS, site);
    return starlight ? resolve(COMPONENTS, starlight.id) : null;
  };
  const order = fromStarlight ? [throughStarlight, fromSite] : [fromSite, throughStarlight];
  for (const attempt of order) {
    const found = await attempt();
    if (found) return found.id;
  }
  throw new Error(
    "astro-mermaid-kit: the source view is 'expressive-code', but astro-expressive-code was " +
      'not found from the site or through Starlight. Install astro-expressive-code, or set ' +
      "sourceView: 'shiki' in mermaidKit().",
  );
}

/**
 * The part of a Vite plugin this one uses. Written out here because `vite` is Astro's
 * dependency, not the kit's, so its types cannot be imported.
 */
export interface ExpressiveCodeModulePlugin {
  name: string;
  load(this: { resolve: Resolve }, id: string): Promise<string | undefined>;
}

/** The Vite plugin that serves Expressive Code's component in place of the stub. */
export function expressiveCodeModule(
  options: ExpressiveCodeModuleOptions,
): ExpressiveCodeModulePlugin {
  return {
    name: 'astro-mermaid-kit:expressive-code',
    async load(id) {
      if (id.replace(/[?#].*$/, '') !== EXPRESSIVE_CODE_STUB || !options.enabled()) {
        return undefined;
      }
      const file = await resolveExpressiveCodeComponents(
        (source, importer) => this.resolve(source, importer),
        options,
      );
      return `export { Code } from ${JSON.stringify(file)};`;
    },
  };
}
