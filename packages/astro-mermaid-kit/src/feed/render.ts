// Draws the diagrams the feed links to, after the build. Ported from the blog's
// render-diagram-images script: serve the build output, open each page the feed helper named in
// headless Chromium, let the site's own runtime draw the diagrams in light mode, and save each
// one where the feed points.
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegrationLogger } from 'astro';
import { readManifest, readState } from '../state.js';
import type { FeedImageEntry } from '../state.js';
import { findChromium } from './chromium.js';
import type { FeedPage } from './chromium.js';

const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** `/`, `/docs/`: a base that starts and ends with a slash. */
function normaliseBase(base: string): string {
  const trimmed = base.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

/**
 * Serves `dist` the way the live site does: under the site's base, with `index.html` for
 * folder URLs. Astro writes files to the root of `dist` while their URLs carry the base.
 */
async function serve(dist: string, base: string): Promise<{ server: Server; origin: string }> {
  const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    if (!pathname.startsWith(base)) return void response.writeHead(404).end();
    let file = join(dist, pathname.slice(base.length));
    if (file !== dist && !file.startsWith(dist + sep)) return void response.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return void response.writeHead(404).end();
    response.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    });
    createReadStream(file).pipe(response);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return { server, origin: `http://127.0.0.1:${port}` };
}

/** The pages to open, each with the images it still needs, in manifest order. */
function pendingByPage(entries: FeedImageEntry[], dist: string) {
  const pages = new Map<string, Map<string, FeedImageEntry>>();
  const seen = new Set<string>();
  let reused = 0;
  for (const entry of entries) {
    // The same diagram on two pages is one file: draw it once.
    if (seen.has(entry.path)) continue;
    seen.add(entry.path);
    if (existsSync(join(dist, entry.path))) {
      reused++;
      continue;
    }
    const pathname = new URL(entry.page).pathname;
    let page = pages.get(pathname);
    if (!page) pages.set(pathname, (page = new Map()));
    page.set(entry.source, entry);
  }
  return { pages, reused };
}

/** Draws the page's wanted diagrams to their files. Returns how many it wrote. */
async function renderPage(
  page: FeedPage,
  url: string,
  pathname: string,
  wanted: Map<string, FeedImageEntry>,
  dist: string,
  darkSelector: string,
): Promise<number> {
  const response = await page.goto(url);
  if (response && !response.ok()) {
    throw new Error(
      `astro-mermaid-kit: the feed links ${pathname} to diagram images, but the build output ` +
        `answered ${response.status()} for it. Is the feed's url under the site's base?`,
    );
  }
  const dark = await page.evaluate(
    (selector) => document.documentElement.matches(selector),
    darkSelector,
  );
  if (dark) {
    throw new Error(
      `astro-mermaid-kit: ${pathname} opened in dark mode (it matches "${darkSelector}"), ` +
        'so its feed images would not be light',
    );
  }
  const diagrams = page.locator('pre.mermaid');
  const total = await diagrams.count();
  const done = new Set<string>();
  for (let i = 0; i < total; i++) {
    const diagram = diagrams.nth(i);
    const source = await diagram.getAttribute('data-diagram');
    const entry = source === null ? undefined : wanted.get(source);
    if (!entry || done.has(entry.path)) continue;
    await diagram.locator(':scope > svg').waitFor({ state: 'visible', timeout: 15_000 });
    // A screenshot only shows the diagram's box, so a diagram wider or taller than its box
    // would be cut off in the image. Fail the build instead of shipping half a diagram.
    const fit = await diagram.evaluate((pre) => {
      const box = pre.getBoundingClientRect();
      const svg = pre.querySelector(':scope > svg')?.getBoundingClientRect();
      return {
        overflows: pre.scrollWidth > pre.clientWidth || pre.scrollHeight > pre.clientHeight,
        outside:
          !svg ||
          svg.left < box.left - 1 ||
          svg.right > box.right + 1 ||
          svg.top < box.top - 1 ||
          svg.bottom > box.bottom + 1,
      };
    });
    if (fit.overflows || fit.outside) {
      throw new Error(
        `astro-mermaid-kit: diagram ${i + 1} on ${pathname} doesn't fit its box, so its feed ` +
          'image would be cut off',
      );
    }
    const file = join(dist, entry.path);
    mkdirSync(dirname(file), { recursive: true });
    if (extname(file) === '.svg') {
      const svg = await diagram
        .locator(':scope > svg')
        .evaluate((element) => new XMLSerializer().serializeToString(element));
      writeFileSync(file, svg);
    } else {
      await diagram.screenshot({ path: file, animations: 'disabled' });
    }
    done.add(entry.path);
  }
  const missing = [...wanted.values()].filter((entry) => !done.has(entry.path));
  if (missing.length) {
    throw new Error(
      `astro-mermaid-kit: ${missing.length} diagram(s) the feed links to were not found on ` +
        `${pathname}: ${missing.map((entry) => entry.path).join(', ')}`,
    );
  }
  return done.size;
}

/**
 * Draws every image the feed helper recorded during this build into `dir`, the build output.
 * Images already there are kept. Does nothing, and loads no browser, when the feed named no
 * image. A diagram that cannot be drawn, or an error on the page, fails the build: the feed
 * already links to the image.
 */
export async function renderFeedImages(args: {
  dir: URL;
  logger: AstroIntegrationLogger;
}): Promise<{ rendered: number; reused: number }> {
  const entries = readManifest();
  if (!entries.length) return { rendered: 0, reused: 0 };

  const dist = fileURLToPath(args.dir).replace(/[\\/]+$/, '');
  const { pages, reused } = pendingByPage(entries, dist);
  let rendered = 0;
  if (pages.size) {
    const chromium = await findChromium();
    if (!chromium) {
      throw new Error(
        'astro-mermaid-kit: the feed links to diagram images, but Playwright Chromium was not ' +
          'found to draw them. Run: pnpm exec playwright install chromium',
      );
    }
    const state = readState();
    const scale = state.options.feed ? state.options.feed.scale : 2;
    const base = normaliseBase(state.base);
    const { server, origin } = await serve(dist, base);
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({
        colorScheme: 'light',
        deviceScaleFactor: scale,
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      for (const [pathname, wanted] of pages) {
        rendered += await renderPage(
          page,
          origin + pathname,
          pathname,
          wanted,
          dist,
          state.options.darkSelector,
        );
        if (errors.length) {
          throw new Error(
            `astro-mermaid-kit: errors on ${pathname} while drawing feed images:\n` +
              errors.join('\n'),
          );
        }
      }
    } finally {
      await browser.close();
      server.close();
    }
  }
  args.logger.info(`feed images: ${rendered} rendered, ${reused} reused`);
  return { rendered, reused };
}
