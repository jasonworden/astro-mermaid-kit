import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AstroIntegrationLogger } from 'astro';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveOptions } from '../options.js';
import type { ResolvedOptions } from '../options.js';
import { STATE_ENV, initState, recordFeedImage } from '../state.js';
import type { ChromiumLauncher, FeedLocator, FeedPage } from './chromium.js';
import { findChromium } from './chromium.js';
import { diagramImagePath } from './image-path.js';
import { renderFeedImages } from './render.js';

vi.mock('./chromium.js', () => ({ findChromium: vi.fn() }));

const A = 'flowchart LR\n  A --> B';
const B = 'sequenceDiagram\n  A->>B: hi';

let root: string;
let dist: string;
let previousState: string | undefined;
let resolved: ResolvedOptions;
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };

/** What the fake browser saw. */
interface Recorded {
  visited: string[];
  screenshots: string[];
  closed: boolean;
}

/**
 * A stand-in for Playwright's Chromium. Every page shows `sources` as `pre.mermaid`
 * elements; `fit` is what the fit check inside the page reports.
 */
function fakeChromium(
  sources: string[],
  fit = { overflows: false, outside: false },
  status = 200,
): { chromium: ChromiumLauncher; seen: Recorded } {
  const seen: Recorded = { visited: [], screenshots: [], closed: false };
  const diagram = (source: string): FeedLocator => {
    const self: FeedLocator = {
      count: async () => 1,
      nth: () => self,
      locator: () => self,
      waitFor: async () => {},
      getAttribute: async () => source,
      evaluate: async <R>() => fit as R,
      screenshot: async ({ path }) => {
        seen.screenshots.push(path);
        writeFileSync(path, 'png');
      },
    };
    return self;
  };
  const diagrams: FeedLocator = {
    count: async () => sources.length,
    nth: (i) => diagram(sources[i]!),
    locator: () => diagrams,
    waitFor: async () => {},
    getAttribute: async () => null,
    evaluate: async <R>() => undefined as R,
    screenshot: async () => {},
  };
  const page: FeedPage = {
    on: () => {},
    goto: async (url) => {
      seen.visited.push(url);
      return { ok: () => status < 400, status: () => status };
    },
    locator: () => diagrams,
    // The dark-mode check: the page is light.
    evaluate: async <R>() => false as R,
  };
  const chromium: ChromiumLauncher = {
    launch: async () => ({
      newContext: async () => ({ newPage: async () => page }),
      close: async () => {
        seen.closed = true;
      },
    }),
  };
  return { chromium, seen };
}

function record(page: string, source: string) {
  const path = diagramImagePath(source, resolved, 'png');
  recordFeedImage({ page, source, path });
  return path;
}

const run = () =>
  renderFeedImages({
    dir: pathToFileURL(`${dist}/`),
    logger: logger as unknown as AstroIntegrationLogger,
  });

beforeEach(() => {
  previousState = process.env[STATE_ENV];
  root = mkdtempSync(join(tmpdir(), 'amk-render-'));
  dist = join(root, 'dist');
  mkdirSync(dist);
  resolved = resolveOptions({}, { highlighter: 'shiki', starlight: false });
  initState(pathToFileURL(`${root}/cache/`), resolved, { base: '/' });
  vi.mocked(findChromium).mockReset();
  logger.info.mockReset();
});

afterEach(() => {
  if (previousState === undefined) delete process.env[STATE_ENV];
  else process.env[STATE_ENV] = previousState;
  rmSync(root, { recursive: true, force: true });
});

describe('renderFeedImages', () => {
  it('does nothing when the manifest is empty', async () => {
    expect(await run()).toEqual({ rendered: 0, reused: 0 });
    expect(findChromium).not.toHaveBeenCalled();
  });

  it('screenshots each recorded diagram into the build output', async () => {
    const { chromium, seen } = fakeChromium([A, B]);
    vi.mocked(findChromium).mockResolvedValue(chromium);
    const a = record('https://x.test/blog/a/', A);
    const b = record('https://x.test/blog/a/', B);
    expect(await run()).toEqual({ rendered: 2, reused: 0 });
    expect(seen.visited).toHaveLength(1);
    expect(seen.visited[0]).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/blog\/a\/$/);
    expect(seen.screenshots).toEqual([join(dist, a), join(dist, b)]);
    expect(seen.closed).toBe(true);
  });

  it('counts an image that already exists as reused and does not screenshot it', async () => {
    const { chromium, seen } = fakeChromium([A, B]);
    vi.mocked(findChromium).mockResolvedValue(chromium);
    const a = record('https://x.test/blog/a/', A);
    const b = record('https://x.test/blog/a/', B);
    mkdirSync(join(dist, '_mermaid'));
    writeFileSync(join(dist, a), 'old');
    expect(await run()).toEqual({ rendered: 1, reused: 1 });
    expect(seen.screenshots).toEqual([join(dist, b)]);
  });

  it('draws a diagram shared by two pages once', async () => {
    const { chromium, seen } = fakeChromium([A]);
    vi.mocked(findChromium).mockResolvedValue(chromium);
    record('https://x.test/blog/a/', A);
    record('https://x.test/blog/b/', A);
    expect(await run()).toEqual({ rendered: 1, reused: 0 });
    expect(seen.visited).toHaveLength(1);
  });

  it('rejects when a diagram overflows its box, and still closes the browser', async () => {
    const { chromium, seen } = fakeChromium([A], { overflows: true, outside: false });
    vi.mocked(findChromium).mockResolvedValue(chromium);
    const a = record('https://x.test/blog/a/', A);
    await expect(run()).rejects.toThrow(/doesn't fit its box/);
    expect(existsSync(join(dist, a))).toBe(false);
    expect(seen.closed).toBe(true);
  });

  it('rejects when a recorded diagram is not on its page', async () => {
    const { chromium } = fakeChromium([B]);
    vi.mocked(findChromium).mockResolvedValue(chromium);
    record('https://x.test/blog/a/', A);
    await expect(run()).rejects.toThrow(/not found on \/blog\/a\//);
  });

  it('rejects when the page is not in the build output', async () => {
    const { chromium } = fakeChromium([A], undefined, 404);
    vi.mocked(findChromium).mockResolvedValue(chromium);
    record('https://x.test/blog/a/', A);
    await expect(run()).rejects.toThrow(/answered 404 for it/);
  });

  it('rejects when Chromium is missing but the feed links to images', async () => {
    vi.mocked(findChromium).mockResolvedValue(null);
    record('https://x.test/blog/a/', A);
    await expect(run()).rejects.toThrow(/Chromium/);
  });
});
