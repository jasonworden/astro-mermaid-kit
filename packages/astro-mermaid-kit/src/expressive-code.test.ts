import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  EXPRESSIVE_CODE_STUB,
  expressiveCodeModule,
  resolveExpressiveCodeComponents,
} from './expressive-code.js';
import { Code } from './components/expressive-code-stub.js';

const SITE = '/site/astro.config.mjs';
const EC = '/site/node_modules/astro-expressive-code/components/index.ts';
const STARLIGHT = '/store/starlight/dist/components.ts';
const EC_IN_STARLIGHT = '/store/astro-expressive-code/components/index.ts';

const IN_SITE = { [`${SITE} > astro-expressive-code/components`]: EC };
const IN_STARLIGHT = {
  [`${SITE} > @astrojs/starlight/components`]: STARLIGHT,
  [`${STARLIGHT} > astro-expressive-code/components`]: EC_IN_STARLIGHT,
};

/** A resolver that knows the given `importer > source` pairs and nothing else. */
const resolver = (known: Record<string, string>) =>
  vi.fn(async (source: string, importer: string) => {
    const id = known[`${importer} > ${source}`];
    return id ? { id } : null;
  });

describe('the stub', () => {
  it('is a real file that exports no component', () => {
    expect(existsSync(EXPRESSIVE_CODE_STUB)).toBe(true);
    expect(EXPRESSIVE_CODE_STUB).toMatch(/\/src\/components\/expressive-code-stub\.ts$/);
    expect(Code).toBeUndefined();
  });
});

describe('resolveExpressiveCodeComponents', () => {
  const site = { root: '/site/', fromStarlight: false };
  const starlight = { root: '/site', fromStarlight: true };

  it("resolves from the site's root when the site runs its own Expressive Code", async () => {
    const resolve = resolver(IN_SITE);
    expect(await resolveExpressiveCodeComponents(resolve, site)).toBe(EC);
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it("prefers the site's copy when the site lists its own integration beside Starlight", async () => {
    const resolve = resolver({ ...IN_SITE, ...IN_STARLIGHT });
    expect(await resolveExpressiveCodeComponents(resolve, site)).toBe(EC);
  });

  it('resolves through Starlight when Starlight added Expressive Code', async () => {
    expect(await resolveExpressiveCodeComponents(resolver(IN_STARLIGHT), starlight)).toBe(
      EC_IN_STARLIGHT,
    );
  });

  it("prefers Starlight's copy to another version the site installed", async () => {
    const resolve = resolver({ ...IN_SITE, ...IN_STARLIGHT });
    expect(await resolveExpressiveCodeComponents(resolve, starlight)).toBe(EC_IN_STARLIGHT);
  });

  it('tries the other place second', async () => {
    expect(await resolveExpressiveCodeComponents(resolver(IN_SITE), starlight)).toBe(EC);
    expect(await resolveExpressiveCodeComponents(resolver(IN_STARLIGHT), site)).toBe(
      EC_IN_STARLIGHT,
    );
  });

  it('says what to do when the package is not found', async () => {
    await expect(resolveExpressiveCodeComponents(resolver({}), site)).rejects.toThrow(
      /astro-expressive-code was not found.*sourceView: 'shiki'/,
    );
  });
});

describe('expressiveCodeModule', () => {
  const load = (enabled: boolean, known: Record<string, string>, id = EXPRESSIVE_CODE_STUB) => {
    const plugin = expressiveCodeModule({
      enabled: () => enabled,
      root: '/site/',
      fromStarlight: false,
    });
    const resolve = resolver(known);
    return { resolve, code: plugin.load.call({ resolve }, id) };
  };

  it('leaves other modules alone', async () => {
    const { code, resolve } = load(true, IN_SITE, '/some/file.ts');
    expect(await code).toBeUndefined();
    expect(resolve).not.toHaveBeenCalled();
  });

  it("serves Expressive Code's Code in place of the stub when enabled", async () => {
    const { code } = load(true, IN_SITE);
    expect(await code).toBe(`export { Code } from ${JSON.stringify(EC)};`);
  });

  it('knows the stub with a query on its id', async () => {
    const { code } = load(true, IN_SITE, `${EXPRESSIVE_CODE_STUB}?v=1`);
    expect(await code).toBe(`export { Code } from ${JSON.stringify(EC)};`);
  });

  it('leaves the stub as written, and resolves nothing, when not enabled', async () => {
    const { code, resolve } = load(false, IN_SITE);
    expect(await code).toBeUndefined();
    expect(resolve).not.toHaveBeenCalled();
  });

  it('asks whether it is enabled on each load', async () => {
    let enabled = false;
    const plugin = expressiveCodeModule({
      enabled: () => enabled,
      root: '/site/',
      fromStarlight: false,
    });
    const context = { resolve: resolver(IN_SITE) };
    expect(await plugin.load.call(context, EXPRESSIVE_CODE_STUB)).toBeUndefined();
    enabled = true;
    expect(await plugin.load.call(context, EXPRESSIVE_CODE_STUB)).toBeDefined();
  });
});
