import { existsSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
  EXPRESSIVE_CODE_STUB,
  expressiveCodeModule,
  resolveExpressiveCodeComponents,
  sameFile,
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

describe('telling the stub from the id Vite gives', () => {
  // The package's `src/` reached through a symlink, as with `resolve.preserveSymlinks` on a
  // site whose node_modules links to the package.
  const temp = mkdtempSync(join(tmpdir(), 'amk-stub-'));
  const linkedSrc = join(temp, 'src');
  symlinkSync(dirname(dirname(EXPRESSIVE_CODE_STUB)), linkedSrc, 'dir');
  const linked = join(linkedSrc, 'components', 'expressive-code-stub.ts');
  afterAll(() => rmSync(temp, { recursive: true, force: true }));

  const load = (id: string, enabled = true) => {
    const warn = vi.fn();
    const plugin = expressiveCodeModule({
      enabled: () => enabled,
      root: '/site/',
      fromStarlight: false,
      warn,
    });
    const context = { resolve: resolver(IN_SITE) };
    return { warn, plugin, context, code: plugin.load.call(context, id) };
  };
  const SERVED = `export { Code } from ${JSON.stringify(EC)};`;

  it('knows the stub through a symlinked path', async () => {
    expect(linked).not.toBe(EXPRESSIVE_CODE_STUB);
    expect(sameFile(linked, EXPRESSIVE_CODE_STUB)).toBe(true);
    const { code, warn } = load(linked);
    expect(await code).toBe(SERVED);
    expect(warn).not.toHaveBeenCalled();
  });

  it('knows the stub with backslashes in its id', async () => {
    const { code } = load(EXPRESSIVE_CODE_STUB.replace(/\//g, '\\'));
    // On a POSIX file system the backslash form is no file, so only the slashes are tested.
    expect(await code).toBe(SERVED);
  });

  it('takes a differing drive-letter case for the same file on Windows only', () => {
    const upper = 'C:/site/node_modules/astro-mermaid-kit/src/components/expressive-code-stub.ts';
    const lower =
      'c:\\site\\node_modules\\astro-mermaid-kit\\src\\components\\expressive-code-stub.ts';
    expect(sameFile(upper, lower, 'win32')).toBe(true);
    expect(sameFile(upper, lower, 'linux')).toBe(false);
  });

  it("warns once, and leaves the file alone, for another copy's stub", async () => {
    const other = '/elsewhere/astro-mermaid-kit/src/components/expressive-code-stub.ts';
    const { code, warn, plugin, context } = load(other);
    expect(await code).toBeUndefined();
    expect(await plugin.load.call(context, other)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain(other);
    expect(warn.mock.calls[0]![0]).toContain('Shiki');
  });

  it("says nothing about another copy's stub when Expressive Code does not run", async () => {
    const { code, warn } = load('/elsewhere/src/components/expressive-code-stub.ts', false);
    expect(await code).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });
});
