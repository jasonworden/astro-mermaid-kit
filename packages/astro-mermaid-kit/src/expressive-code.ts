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

/** The stub's path inside the package, which every id that reaches it ends with. */
const STUB_SUFFIX = '/src/components/expressive-code-stub.ts';

const slashes = (path: string): string => path.replace(/\\/g, '/');

/** A path with symlinks followed, or as given when it is not on disk. Remembered per path. */
const realPaths = new Map<string, string>();
function realPath(path: string): string {
  let real = realPaths.get(path);
  if (real === undefined) {
    try {
      real = realpathSync(path);
    } catch {
      real = path;
    }
    realPaths.set(path, real);
  }
  return real;
}

/**
 * The stub's file. It ships as source beside the component; from `dist/` and from `src/` alike
 * it is at `../src/components/`.
 */
export const EXPRESSIVE_CODE_STUB = slashes(
  realPath(fileURLToPath(new URL(`..${STUB_SUFFIX}`, import.meta.url))),
);

/**
 * Whether two paths name one file. Vite may hand the plugin a path that is not the real one:
 * with `resolve.preserveSymlinks` the id keeps the symlink it was reached through, and on
 * Windows the drive letter's case and the slashes vary. So both are compared as real paths,
 * with forward slashes, and without regard to case on Windows.
 */
export function sameFile(a: string, b: string, platform: string = process.platform): boolean {
  const normal = (path: string) => {
    const real = slashes(realPath(path));
    return platform === 'win32' ? real.toLowerCase() : real;
  };
  return normal(a) === normal(b);
}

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
  /**
   * Told, once, when a file named as the stub is loaded that is not this package's stub, so it
   * is left as written and `<MermaidDiagram>` falls back to Shiki.
   */
  warn?: (message: string) => void;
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
  let warned = false;
  return {
    name: 'astro-mermaid-kit:expressive-code',
    async load(id) {
      const path = slashes(id.replace(/[?#].*$/, ''));
      // The cheap test first: this hook sees every module the site loads.
      if (!path.endsWith(STUB_SUFFIX) || !options.enabled()) return undefined;
      if (!sameFile(path, EXPRESSIVE_CODE_STUB)) {
        // Not silently: the site would get Shiki's panel with nothing to say why.
        if (!warned) {
          warned = true;
          options.warn?.(
            `a module at ${path} looks like the kit's Expressive Code stub but is not the ` +
              `file the integration runs from (${EXPRESSIVE_CODE_STUB}), so it was left as it ` +
              'is and <MermaidDiagram> highlights its source with Shiki. This happens when ' +
              'two copies of astro-mermaid-kit are installed.',
          );
        }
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
