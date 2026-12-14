import { describe, expect, it } from 'vitest';
import { resolveOptions } from '../options.js';
import type { MermaidKitOptions } from '../options.js';
import { diagramImagePath } from './image-path.js';

const env = { highlighter: 'shiki', starlight: false } as const;
const resolve = (user: MermaidKitOptions = {}) => resolveOptions(user, env);
const SOURCE = 'flowchart LR\n  A --> B';

describe('diagramImagePath', () => {
  it('names the image _mermaid/<16 hex>.<format>, with no leading slash', () => {
    expect(diagramImagePath(SOURCE, resolve(), 'png')).toMatch(/^_mermaid\/[0-9a-f]{16}\.png$/);
    expect(diagramImagePath(SOURCE, resolve(), 'svg')).toMatch(/^_mermaid\/[0-9a-f]{16}\.svg$/);
  });

  it('is the same for the same inputs', () => {
    expect(diagramImagePath(SOURCE, resolve(), 'png')).toBe(
      diagramImagePath(SOURCE, resolve(), 'png'),
    );
  });

  const base = diagramImagePath(SOURCE, resolve(), 'png');
  const hash = (path: string) => path.replace(/\.\w+$/, '');

  it('changes with the source', () => {
    expect(diagramImagePath(`${SOURCE}\n  B --> C`, resolve(), 'png')).not.toBe(base);
  });

  it('changes with a light palette colour', () => {
    expect(
      diagramImagePath(SOURCE, resolve({ palette: { light: { node: '#123456' } } }), 'png'),
    ).not.toBe(base);
  });

  it('does not change with a dark palette colour', () => {
    expect(
      diagramImagePath(SOURCE, resolve({ palette: { dark: { node: '#123456' } } }), 'png'),
    ).toBe(base);
  });

  it('changes with mermaidConfig', () => {
    expect(
      diagramImagePath(SOURCE, resolve({ mermaidConfig: { flowchart: { curve: 'step' } } }), 'png'),
    ).not.toBe(base);
  });

  it('changes with the format, not only the extension', () => {
    expect(hash(diagramImagePath(SOURCE, resolve(), 'svg'))).not.toBe(hash(base));
  });

  it('changes with the scale', () => {
    expect(diagramImagePath(SOURCE, resolve({ feed: { scale: 3 } }), 'png')).not.toBe(base);
  });
});
