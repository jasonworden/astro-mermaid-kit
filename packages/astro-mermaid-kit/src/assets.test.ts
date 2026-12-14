import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mermaidAssets } from './assets.js';
import { clientConfig, resolveOptions } from './options.js';
import type { MermaidKitOptions } from './options.js';
import { paletteCss } from './palettes/css.js';
import { STATE_ENV, initState } from './state.js';

let cacheRoot: string;
let previous: string | undefined;

beforeEach(() => {
  previous = process.env[STATE_ENV];
  cacheRoot = mkdtempSync(join(tmpdir(), 'amk-assets-'));
});

afterEach(() => {
  if (previous === undefined) delete process.env[STATE_ENV];
  else process.env[STATE_ENV] = previous;
  rmSync(cacheRoot, { recursive: true, force: true });
});

function init(user: MermaidKitOptions) {
  const resolved = resolveOptions(user, { highlighter: 'shiki', starlight: false });
  initState(pathToFileURL(`${cacheRoot}/`), resolved, { base: '/' });
  return resolved;
}

describe('mermaidAssets', () => {
  it('emits nothing while the integration injects both', () => {
    init({});
    expect(mermaidAssets()).toEqual({});
  });

  it('emits the palette variables when styles are not injected', () => {
    const resolved = init({ inject: { styles: false }, palette: 'rose-teal' });
    expect(mermaidAssets()).toEqual({
      paletteCss: paletteCss(resolved.palette, resolved.darkSelector),
    });
  });

  it('emits the runtime config the injected script gets when the runtime is not injected', () => {
    const resolved = init({ inject: { runtime: false }, lightbox: false });
    const { clientConfigJson, paletteCss: css } = mermaidAssets();
    expect(css).toBeUndefined();
    expect(JSON.parse(clientConfigJson!)).toEqual(clientConfig(resolved));
  });

  it('emits both with inject: false', () => {
    init({ inject: false });
    expect(Object.keys(mermaidAssets()).sort()).toEqual(['clientConfigJson', 'paletteCss']);
  });

  it('cannot end the element it is written into', () => {
    // A dark selector may quote any text, and mermaidConfig may hold any string.
    init({
      inject: false,
      darkSelector: "html[data-x='</style><b>']",
      mermaidConfig: { themeCSS: '</script><b>' },
    });
    const { clientConfigJson, paletteCss: css } = mermaidAssets();
    expect(css).not.toContain('<');
    expect(clientConfigJson).not.toContain('<');
    expect(JSON.parse(clientConfigJson!).light.themeCSS).toBe('</script><b>');
  });
});
