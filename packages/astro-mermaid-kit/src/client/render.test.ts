// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mermaidInitConfig, resolveOptions } from '../options.js';
import type { ClientConfig } from './index.js';
import { createRenderer, currentMode } from './render.js';

const mermaidApi = vi.hoisted(() => ({
  initialize: vi.fn(),
  run: vi.fn(),
  registerIconPacks: vi.fn(),
}));
vi.mock('mermaid', () => ({ default: mermaidApi }));

const config: ClientConfig = {
  darkSelector: 'html.dark',
  lightbox: true,
  light: { theme: 'base', marker: 'light' },
  dark: { theme: 'base', marker: 'dark' },
};

const PRE = '<pre class="mermaid" data-diagram="graph TD">graph TD</pre>';

beforeEach(() => {
  // A successful run draws an <svg> into each diagram.
  mermaidApi.run.mockImplementation(async () => {
    for (const pre of document.querySelectorAll('pre.mermaid')) pre.innerHTML = '<svg></svg>';
  });
  document.body.innerHTML = PRE;
});

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.className = '';
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('currentMode', () => {
  it('is light when the dark selector does not match <html>', () => {
    expect(currentMode('html.dark')).toBe('light');
  });

  it('is dark when the dark selector matches <html>', () => {
    document.documentElement.classList.add('dark');
    expect(currentMode('html.dark')).toBe('dark');
  });

  it('accepts an attribute selector', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    expect(currentMode("html[data-theme='dark']")).toBe('dark');
    document.documentElement.removeAttribute('data-theme');
  });
});

describe('createRenderer', () => {
  it('initializes mermaid with the config for the mode, then runs it', async () => {
    const renderer = createRenderer(config);
    await renderer.render('dark');
    expect(mermaidApi.initialize).toHaveBeenCalledWith(config.dark);
    expect(mermaidApi.run).toHaveBeenCalledWith({
      querySelector: 'pre.mermaid',
      suppressErrors: true,
    });
  });

  it('restores each diagram source as text before rendering, so arrows are never parsed as HTML', async () => {
    document.body.innerHTML =
      '<pre class="mermaid" data-processed="true" data-diagram="A --> B"><svg></svg></pre>';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mermaidApi.run.mockResolvedValueOnce(undefined); // draws nothing
    await createRenderer(config).render('light');
    const pre = document.querySelector('pre.mermaid')!;
    expect(pre.textContent).toBe('A --> B');
    expect(pre.hasAttribute('data-processed')).toBe(false);
    expect(pre.querySelector('svg')).toBeNull();
  });

  it('does not import or initialize mermaid on a page without diagrams', async () => {
    document.body.innerHTML = '<p>No diagrams</p>';
    await createRenderer(config).render('light');
    expect(mermaidApi.initialize).not.toHaveBeenCalled();
    expect(mermaidApi.run).not.toHaveBeenCalled();
  });

  it('applies a mode change that arrives mid-render afterwards, and only the last one', async () => {
    let release!: () => void;
    mermaidApi.run.mockImplementationOnce(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    const renderer = createRenderer(config);
    const first = renderer.render('light');
    await vi.waitFor(() => expect(mermaidApi.run).toHaveBeenCalledTimes(1));

    void renderer.render('dark');
    void renderer.render('light');
    void renderer.render('dark');
    release();
    await first;
    await vi.waitFor(() => expect(mermaidApi.run).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(mermaidApi.run).toHaveBeenCalledTimes(2);
    expect(mermaidApi.initialize).toHaveBeenNthCalledWith(1, config.light);
    expect(mermaidApi.initialize).toHaveBeenNthCalledWith(2, config.dark);
  });

  it('does not repeat a render when the queued mode is the one just shown', async () => {
    let release!: () => void;
    mermaidApi.run.mockImplementationOnce(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    const renderer = createRenderer(config);
    const first = renderer.render('light');
    await vi.waitFor(() => expect(mermaidApi.run).toHaveBeenCalledTimes(1));
    void renderer.render('dark');
    void renderer.render('light');
    release();
    await first;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mermaidApi.run).toHaveBeenCalledTimes(1);
  });

  it('leaves the source in place and recovers on the next render when mermaid fails', async () => {
    mermaidApi.run.mockRejectedValueOnce(new Error('Syntax error'));
    const renderer = createRenderer(config);
    await expect(renderer.render('light')).resolves.toBeUndefined();
    expect(document.querySelector('pre.mermaid')!.textContent).toBe('graph TD');
    await renderer.render('dark');
    expect(mermaidApi.run).toHaveBeenCalledTimes(2);
  });

  it('logs once when mermaid fails to load or render', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = new Error('Syntax error');
    mermaidApi.run.mockRejectedValueOnce(failure);
    await createRenderer(config).render('light');
    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[astro-mermaid-kit]'), failure);
  });

  it('logs when afterRender fails, and goes on rendering', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const renderer = createRenderer(config, () => Promise.reject(new Error('lightbox')));
    await renderer.render('light');
    expect(error).toHaveBeenCalledTimes(1);
    await renderer.render('dark');
    expect(mermaidApi.run).toHaveBeenCalledTimes(2);
  });

  it('runs with suppressErrors, and logs how many diagrams kept their source', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    document.body.innerHTML =
      '<pre class="mermaid" data-diagram="bad">bad</pre><pre class="mermaid" data-diagram="graph TD">graph TD</pre>';
    // With suppressErrors Mermaid draws the later diagram and leaves the failed one's text.
    mermaidApi.run.mockImplementationOnce(async () => {
      document.querySelectorAll('pre.mermaid')[1]!.innerHTML = '<svg></svg>';
    });
    await createRenderer(config).render('light');
    expect(mermaidApi.run).toHaveBeenCalledWith(
      expect.objectContaining({ querySelector: 'pre.mermaid', suppressErrors: true }),
    );
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]![0]).toContain('1 of 2');
    const [bad] = document.querySelectorAll('pre.mermaid');
    expect(bad!.textContent).toBe('bad');
  });

  it('puts back the source of a diagram that failed, which Mermaid leaves empty', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    document.body.innerHTML =
      '<pre class="mermaid" data-diagram="A -->">A --&gt;</pre><pre class="mermaid" data-diagram="graph TD">graph TD</pre>';
    // With suppressErrorRendering, Mermaid empties a diagram that fails and draws nothing.
    mermaidApi.run.mockImplementationOnce(async () => {
      const [bad, good] = document.querySelectorAll('pre.mermaid');
      bad!.replaceChildren();
      good!.innerHTML = '<svg></svg>';
    });
    await createRenderer(config).render('light');
    const [bad, good] = document.querySelectorAll('pre.mermaid');
    expect(bad!.textContent).toBe('A -->');
    expect(good!.querySelector('svg')).not.toBeNull();
  });

  it('calls afterRender once per render, also after a failed one', async () => {
    const afterRender = vi.fn();
    mermaidApi.run.mockRejectedValueOnce(new Error('Syntax error'));
    const renderer = createRenderer(config, afterRender);
    await renderer.render('light');
    await renderer.render('dark');
    expect(afterRender).toHaveBeenCalledTimes(2);
  });

  it('does not call afterRender on a page without diagrams', async () => {
    document.body.innerHTML = '<p>No diagrams</p>';
    const afterRender = vi.fn();
    await createRenderer(config, afterRender).render('light');
    expect(afterRender).not.toHaveBeenCalled();
  });
});

// Ported from the starter's theme-render.test.ts. That test checked the Mermaid
// settings the starter's own theme module passed to mermaid.initialize(); here the
// same settings come from the kit's mermaidInitConfig(), which the runtime must pass
// through unchanged. Mermaid stays mocked, as it was there.
describe('rendering with the kit init config', () => {
  const options = resolveOptions({}, { highlighter: 'none', starlight: false });
  const real: ClientConfig = {
    darkSelector: options.darkSelector,
    lightbox: true,
    light: mermaidInitConfig(options, 'light'),
    dark: mermaidInitConfig(options, 'dark'),
  };

  it('passes the light and dark init config to mermaid unchanged', async () => {
    const renderer = createRenderer(real);
    await renderer.render('light');
    await renderer.render('dark');
    expect(mermaidApi.initialize).toHaveBeenNthCalledWith(1, real.light);
    expect(mermaidApi.initialize).toHaveBeenNthCalledWith(2, real.dark);
  });

  it('pins the Mermaid 11 layout, look and label sizing and leaves room below subgraph titles', async () => {
    await createRenderer(real).render('light');
    expect(mermaidApi.initialize).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startOnLoad: false,
        layout: 'dagre',
        look: 'classic',
        theme: 'base',
        themeCSS: expect.stringContaining('font-weight: 500'),
        flowchart: expect.objectContaining({
          wrappingWidth: 200,
          minNodeWidth: 0,
          subGraphTitleMargin: expect.objectContaining({ bottom: 16 }),
        }),
      }),
    );
  });
});

describe('icon packs', () => {
  const withPacks: ClientConfig = {
    ...config,
    iconPacks: [{ name: 'kit', icons: { icons: { box: { body: '<rect/>' } } } }],
  };

  it('does not register packs on a page without diagrams', async () => {
    document.body.replaceChildren();
    await createRenderer(withPacks).render('light');
    expect(mermaidApi.registerIconPacks).not.toHaveBeenCalled();
  });

  it('registers the packs before the first run, and once for every later render', async () => {
    const order: string[] = [];
    mermaidApi.registerIconPacks.mockImplementation(() => order.push('register'));
    mermaidApi.initialize.mockImplementation(() => order.push('initialize'));
    const renderer = createRenderer(withPacks);
    await renderer.render('light');
    await renderer.render('dark');
    expect(order).toEqual(['register', 'initialize', 'initialize']);
    expect(mermaidApi.registerIconPacks).toHaveBeenCalledWith([
      { name: 'kit', icons: { prefix: 'kit', icons: { box: { body: '<rect/>' } } } },
    ]);
  });
});
