// The `captions` option: on or off, and the wording of the generated captions per diagram
// type. Resolved once, in option resolving, into a plain table the adapters, the component and
// the feed helper all read (the component and the feed through the build-state file). Imports
// nothing from Node: options.ts is browser-safe.
import { BUILT_IN_TYPES, SYNTAX_REFERENCE_URL, typeKey } from './diagram-meta.js';
import type { CaptionType, CaptionTypes } from './diagram-meta.js';

/** A site's wording for one diagram type, keyed by the diagram's first keyword. */
export interface CaptionTypeOptions {
  /**
   * Spoken name: the Enlarge button's label and the feed's alt text, e.g. "task board".
   * Required for a new keyword; for a built-in one it keeps the kit's when left out.
   */
  label?: string;
  /** Caption words before the keyword, e.g. "user ". */
  before?: string;
  /** Caption words after the keyword, e.g. " board". */
  after?: string;
  /** The caption's "A" or "An". Chosen from the words before the keyword, or the keyword. */
  article?: 'A' | 'An';
  /** The caption's link. Default: the kit's link for a built-in type, else Mermaid's syntax reference. */
  docUrl?: string;
}

/** The object form of the `captions` option. */
export interface CaptionOptions {
  /** The trailing " in Mermaid" with its link to mermaid.js.org. Default true. */
  mermaidLink?: boolean;
  /**
   * Add a diagram type, or reword one. Keyed by the diagram's first keyword, matched as the
   * built-in table does: case-insensitive, `-beta`/`-v2` suffixes ignored.
   */
  types?: Record<string, CaptionTypeOptions>;
}

/** The resolved wording: plain data, carried in the build-state file. */
export interface CaptionWording {
  mermaidLink: boolean;
  types: CaptionTypes;
}

const FIELDS = ['label', 'before', 'after', 'article', 'docUrl'] as const;

function fail(message: string): never {
  throw new Error(`astro-mermaid-kit: captions${message}`);
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function isHttpUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol } = new URL(value);
  return protocol === 'http:' || protocol === 'https:';
}

/** One entry merged over the built-in one for its key, if any. */
function resolveType(key: string, name: string, given: unknown): CaptionType {
  const where = `.types.${name}`;
  if (!isObject(given)) fail(`${where} must be an object`);
  const base: CaptionType | undefined = Object.hasOwn(BUILT_IN_TYPES, key)
    ? BUILT_IN_TYPES[key]
    : undefined;
  const { label, before, after, article, docUrl } = given;
  if (label === undefined) {
    if (!base) fail(`${where}.label is required for a new type, as a non-empty string`);
  } else if (typeof label !== 'string' || label === '') {
    fail(`${where}.label must be a non-empty string`);
  }
  for (const [field, value] of [
    ['before', before],
    ['after', after],
  ] as const) {
    if (value !== undefined && typeof value !== 'string')
      fail(`${where}.${field} must be a string`);
  }
  if (article !== undefined && article !== 'A' && article !== 'An') {
    fail(`${where}.article must be 'A' or 'An'`);
  }
  if (docUrl !== undefined && (typeof docUrl !== 'string' || !isHttpUrl(docUrl))) {
    fail(`${where}.docUrl must be an absolute http(s) URL`);
  }
  const merged: CaptionType = { ...(base ?? { label: '', docUrl: SYNTAX_REFERENCE_URL }) };
  for (const field of FIELDS) {
    if (given[field] !== undefined)
      (merged as unknown as Record<string, unknown>)[field] = given[field];
  }
  // A built-in spoken article ("An XY chart") belongs to the built-in label.
  if (base && merged.label !== base.label) delete merged.spokenArticle;
  // Carried over from a resolved table passed in again (the integration hands its resolved
  // wording to the adapters), where the label is the one it was chosen for.
  if (given.spokenArticle === 'A' || given.spokenArticle === 'An') {
    merged.spokenArticle = given.spokenArticle;
  }
  return merged;
}

/**
 * `captions`, resolved: whether captions show, and the wording table. The table is the kit's
 * own unless the option is an object with `types`. Throws on anything malformed.
 */
export function resolveCaptions(option: unknown): {
  captions: boolean;
  captionWording: CaptionWording;
} {
  if (option === undefined || typeof option === 'boolean') {
    return {
      captions: option ?? true,
      captionWording: { mermaidLink: true, types: BUILT_IN_TYPES },
    };
  }
  if (!isObject(option)) fail(' must be a boolean or an object');
  const { mermaidLink, types } = option;
  if (mermaidLink !== undefined && typeof mermaidLink !== 'boolean') {
    fail('.mermaidLink must be a boolean');
  }
  if (types !== undefined && !isObject(types)) fail('.types must be an object');
  // Own properties only, set with fromEntries so a `__proto__` key stays an ordinary key.
  const entries = Object.entries(types ?? {}).map(([name, given]) => {
    const key = typeKey(name);
    if (!key) fail('.types has an empty key');
    return [key, resolveType(key, name, given)] as const;
  });
  return {
    captions: true,
    captionWording: {
      mermaidLink: mermaidLink ?? true,
      types: Object.fromEntries([...Object.entries(BUILT_IN_TYPES), ...entries]),
    },
  };
}
