import { describe, expect, it, vi } from 'vitest';
import {
  EXPRESSIVE_CODE_MODULE,
  expressiveCodeModule,
  resolveExpressiveCodeComponents,
} from './expressive-code.js';

const SITE = '/site/astro.config.mjs';
const EC = '/site/node_modules/astro-expressive-code/components/index.ts';
const STARLIGHT = '/store/starlight/dist/components.ts';
const EC_IN_STARLIGHT = '/store/astro-expressive-code/components/index.ts';

/** A resolver that knows the given `importer > source` pairs and nothing else. */
const resolver = (known: Record<string, string>) =>
  vi.fn(async (source: string, importer: string) => {
    const id = known[`${importer} > ${source}`];
    return id ? { id } : null;
  });

describe('resolveExpressiveCodeComponents', () => {
  it("resolves from the site's root when the site has the package", async () => {
    const resolve = resolver({ [`${SITE} > astro-expressive-code/components`]: EC });
    expect(await resolveExpressiveCodeComponents(resolve, '/site/')).toBe(EC);
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('resolves through Starlight when the site does not have the package', async () => {
    const resolve = resolver({
      [`${SITE} > @astrojs/starlight/components`]: STARLIGHT,
      [`${STARLIGHT} > astro-expressive-code/components`]: EC_IN_STARLIGHT,
    });
    expect(await resolveExpressiveCodeComponents(resolve, '/site')).toBe(EC_IN_STARLIGHT);
  });

  it('says what to do when the package is not found', async () => {
    await expect(resolveExpressiveCodeComponents(resolver({}), '/site')).rejects.toThrow(
      /astro-expressive-code was not found.*sourceView to 'shiki'/,
    );
  });
});

describe('expressiveCodeModule', () => {
  const load = (enabled: boolean, known: Record<string, string>) => {
    const plugin = expressiveCodeModule({ enabled, root: '/site/' });
    const id = plugin.resolveId(EXPRESSIVE_CODE_MODULE);
    expect(id).toBeDefined();
    const resolve = resolver(known);
    return { resolve, code: plugin.load.call({ resolve }, id!) };
  };

  it('leaves other modules alone', async () => {
    const plugin = expressiveCodeModule({ enabled: true, root: '/site/' });
    expect(plugin.resolveId('astro-expressive-code/components')).toBeUndefined();
    expect(await plugin.load.call({ resolve: resolver({}) }, '/some/file.ts')).toBeUndefined();
  });

  it("re-exports Expressive Code's Code when the source view is expressive-code", async () => {
    const { code } = load(true, { [`${SITE} > astro-expressive-code/components`]: EC });
    expect(await code).toBe(`export { Code } from ${JSON.stringify(EC)};`);
  });

  it('names no package and resolves nothing on any other site', async () => {
    const { code, resolve } = load(false, {});
    expect(await code).toBe('export const Code = undefined;');
    expect(resolve).not.toHaveBeenCalled();
  });
});
