// Playwright is an optional peer: it is only ever loaded here, with a dynamic import, so a
// site without it still builds.
import { existsSync } from 'node:fs';
import type { Browser } from '@playwright/test';

/** Set to `1` to behave as if Playwright were not installed. The fixtures use it. */
export const NO_PLAYWRIGHT_ENV = 'ASTRO_MERMAID_KIT_NO_PLAYWRIGHT';

/** The part of Playwright's `chromium` the kit uses. */
export interface ChromiumLauncher {
  launch: (o: object) => Promise<Browser>;
}

interface PlaywrightModule {
  chromium?: ChromiumLauncher & { executablePath: () => string };
}

const PACKAGES = ['playwright', '@playwright/test'];

let cached: Promise<ChromiumLauncher | null> | undefined;

async function locate(): Promise<ChromiumLauncher | null> {
  for (const name of PACKAGES) {
    let chromium: PlaywrightModule['chromium'];
    try {
      // A variable specifier keeps TypeScript and bundlers from resolving the package.
      chromium = ((await import(name)) as PlaywrightModule).chromium;
    } catch {
      continue;
    }
    if (!chromium) continue;
    // Playwright can be installed without the Chromium build it expects.
    let path: string;
    try {
      path = chromium.executablePath();
    } catch {
      return null;
    }
    return existsSync(path) ? chromium : null;
  }
  return null;
}

/**
 * Playwright's Chromium, from `playwright` or else `@playwright/test`, or `null` when
 * neither imports or its browser is not on disk. Checked once per process.
 */
export function findChromium(): Promise<ChromiumLauncher | null> {
  if (process.env[NO_PLAYWRIGHT_ENV] === '1') return Promise.resolve(null);
  cached ??= locate();
  return cached;
}

/** For tests: forget the cached answer. */
export function resetChromiumCache(): void {
  cached = undefined;
}
