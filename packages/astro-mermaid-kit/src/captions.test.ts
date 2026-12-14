import { describe, expect, it } from 'vitest';
import { resolveCaptions } from './captions.js';
import { BUILT_IN_TYPES, diagramMeta, spokenText } from './diagram-meta.js';

describe('resolveCaptions', () => {
  it.each([undefined, true])('%j: captions on, the built-in table, the Mermaid link', (option) => {
    expect(resolveCaptions(option)).toEqual({
      captions: true,
      captionWording: { mermaidLink: true, types: BUILT_IN_TYPES },
    });
  });

  it('false: captions off, the built-in table still names diagrams', () => {
    expect(resolveCaptions(false)).toEqual({
      captions: false,
      captionWording: { mermaidLink: true, types: BUILT_IN_TYPES },
    });
  });

  it('an object turns captions on, with mermaidLink as given', () => {
    const { captions, captionWording } = resolveCaptions({ mermaidLink: false });
    expect(captions).toBe(true);
    expect(captionWording.mermaidLink).toBe(false);
    expect(captionWording.types).toEqual(BUILT_IN_TYPES);
  });

  it('overrides only the fields a built-in entry gives, keeping the rest', () => {
    const { types } = resolveCaptions({
      types: { kanban: { label: 'task board' } },
    }).captionWording;
    expect(types.kanban).toEqual({ ...BUILT_IN_TYPES.kanban, label: 'task board' });
    expect(types.flowchart).toEqual(BUILT_IN_TYPES.flowchart);
  });

  it('drops a built-in spoken article when the label changes', () => {
    const { types } = resolveCaptions({
      types: { xychart: { label: 'line chart' } },
    }).captionWording;
    expect(types.xychart!.spokenArticle).toBeUndefined();
    expect(types.xychart!.article).toBe('An');
    const same = resolveCaptions({ types: { xychart: { after: ' plot' } } }).captionWording.types;
    expect(same.xychart!.spokenArticle).toBe('An');
  });

  it('adds a new type, keyed as the built-in table keys keywords', () => {
    const { types } = resolveCaptions({
      types: { 'Wardley-Beta': { label: 'Wardley map', after: ' map' } },
    }).captionWording;
    expect(types.wardley).toEqual({
      label: 'Wardley map',
      after: ' map',
      docUrl: 'https://mermaid.js.org/intro/syntax-reference.html',
    });
  });

  it('is idempotent: a resolved wording resolves to itself', () => {
    const { captionWording } = resolveCaptions({
      mermaidLink: false,
      types: { kanban: { label: 'task board' }, wardley: { label: 'Wardley map' } },
    });
    expect(resolveCaptions(captionWording).captionWording).toEqual(captionWording);
  });

  it('keeps reserved names as own keys, and a source without an entry stays unknown', () => {
    const { types } = resolveCaptions({
      types: JSON.parse('{"__proto__": {"label": "proto chart"}}'),
    }).captionWording;
    expect(Object.hasOwn(types, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(types)).toBe(Object.prototype);
    expect(diagramMeta('__proto__\n  x', types).label).toBe('proto chart');
    expect(diagramMeta('constructor\n  x', types).label).toBe('diagram');
  });

  it('survives a JSON round trip, as it does in the build-state file', () => {
    const { captionWording } = resolveCaptions({ types: { wardley: { label: 'Wardley map' } } });
    expect(JSON.parse(JSON.stringify(captionWording))).toEqual(captionWording);
  });

  it.each([
    ['null', null, 'astro-mermaid-kit: captions must be a boolean or an object'],
    ['a string', 'yes', 'astro-mermaid-kit: captions must be a boolean or an object'],
    [
      'mermaidLink 1',
      { mermaidLink: 1 },
      'astro-mermaid-kit: captions.mermaidLink must be a boolean',
    ],
    ['types an array', { types: [] }, 'astro-mermaid-kit: captions.types must be an object'],
    [
      'an entry not an object',
      { types: { kanban: 'x' } },
      'astro-mermaid-kit: captions.types.kanban must be an object',
    ],
    [
      'a new type with no label',
      { types: { wardley: { after: ' map' } } },
      'astro-mermaid-kit: captions.types.wardley.label is required for a new type, as a non-empty string',
    ],
    [
      'an empty label',
      { types: { kanban: { label: '' } } },
      'astro-mermaid-kit: captions.types.kanban.label must be a non-empty string',
    ],
    [
      'before not a string',
      { types: { kanban: { before: 1 } } },
      'astro-mermaid-kit: captions.types.kanban.before must be a string',
    ],
    [
      'a bad article',
      { types: { kanban: { article: 'The' } } },
      "astro-mermaid-kit: captions.types.kanban.article must be 'A' or 'An'",
    ],
    [
      'a relative docUrl',
      { types: { kanban: { docUrl: '/docs/kanban' } } },
      'astro-mermaid-kit: captions.types.kanban.docUrl must be an absolute http(s) URL',
    ],
    [
      'a javascript: docUrl',
      { types: { kanban: { docUrl: 'javascript:alert(1)' } } },
      'astro-mermaid-kit: captions.types.kanban.docUrl must be an absolute http(s) URL',
    ],
    [
      'an empty key',
      { types: { '': { label: 'x' } } },
      'astro-mermaid-kit: captions.types has an empty key',
    ],
  ])('throws for %s', (_name, option, message) => {
    expect(() => resolveCaptions(option)).toThrow(message);
  });
});

describe('diagramMeta and spokenText with a site table', () => {
  const { types } = resolveCaptions({
    types: {
      kanban: {
        label: 'task board',
        before: 'task ',
        after: '',
        docUrl: 'https://example.test/kanban',
      },
      wardley: { label: 'Wardley map', after: ' map', article: 'A' },
    },
  }).captionWording;

  it('rewords a built-in type', () => {
    expect(diagramMeta('kanban\n  todo', types)).toEqual({
      label: 'task board',
      docUrl: 'https://example.test/kanban',
      article: 'A',
      before: 'task ',
      keyword: 'kanban',
      after: '',
    });
    expect(spokenText(diagramMeta('kanban\n  todo', types), types)).toBe('A task board');
  });

  it('names a new type', () => {
    const meta = diagramMeta('wardley-beta\n  x', types);
    expect(meta).toMatchObject({ label: 'Wardley map', keyword: 'wardley-beta', after: ' map' });
    expect(spokenText(meta, types)).toBe('A Wardley map');
  });

  it('without a table, uses the built-in one', () => {
    expect(diagramMeta('kanban\n  todo').label).toBe('kanban board');
    expect(diagramMeta('wardley\n  x').label).toBe('diagram');
  });
});
