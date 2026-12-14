// The `captions` option: on or off, and the wording of the generated captions per diagram
// type. Resolved once, in option resolving, into a plain table the adapters, the component and
// the feed helper all read (the component and the feed through the build-state file). Imports
// nothing from Node: options.ts is browser-safe.
import { BUILT_IN_TYPES, SYNTAX_REFERENCE_URL, articleFor, typeKey } from './diagram-meta.js';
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
  /** "A" or "An" before `label` in the feed's alt and link text. Chosen from the label. */
  labelArticle?: 'A' | 'An';
  /** The caption's link. Default: the kit's link for a built-in type, else Mermaid's syntax reference. */
  docUrl?: string;
}

/** The object form of the `captions` option. */
export interface CaptionOptions {
  /** The trailing " in Mermaid" with its link to mermaid.js.org. Default true. */
  mermaidLink?: boolean;
  /**
   * Add a diagram type, or reword one. Keyed by the diagram's first keyword, matched as the
   * built-in table matches it: case-insensitive, and only the part before the first `-`
   * (`xychart-beta` and `xychart` are one key; `my-chart` is `my`).
   */
  types?: Record<string, CaptionTypeOptions>;
}

/** The resolved wording: plain data, carried in the build-state file. */
export interface CaptionWording {
  mermaidLink: boolean;
  types: CaptionTypes;
}

const FIELDS = ['label', 'before', 'after', 'article', 'labelArticle', 'docUrl'] as const;
const FIELD_NAMES: ReadonlySet<string> = new Set(FIELDS);

/**
 * Wordings `resolveCaptions` made. The integration hands one to the adapters as is; the adapters
 * accept a `captionWording` only from this set, so its internal fields never come from a site.
 */
const RESOLVED = new WeakSet<CaptionWording>();

/** Whether `value` is a wording `resolveCaptions` returned. */
export function isResolvedWording(value: unknown): value is CaptionWording {
  return typeof value === 'object' && value !== null && RESOLVED.has(value as CaptionWording);
}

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
  for (const field of Object.keys(given)) {
    if (!FIELD_NAMES.has(field)) fail(`${where}.${field} is not an option`);
  }
  const base: CaptionType | undefined = Object.hasOwn(BUILT_IN_TYPES, key)
    ? BUILT_IN_TYPES[key]
    : undefined;
  const { label, before, after, article, labelArticle, docUrl } = given;
  if (label === undefined) {
    if (!base) {
      fail(
        `${where}.label is required: "${name}" is not a built-in diagram type, so it is a new one`,
      );
    }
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
  for (const [field, value] of [
    ['article', article],
    ['labelArticle', labelArticle],
  ] as const) {
    if (value !== undefined && value !== 'A' && value !== 'An') {
      fail(`${where}.${field} must be 'A' or 'An'`);
    }
  }
  if (docUrl !== undefined && (typeof docUrl !== 'string' || !isHttpUrl(docUrl))) {
    fail(`${where}.docUrl must be an absolute http(s) URL`);
  }
  const merged = { ...(base ?? { docUrl: SYNTAX_REFERENCE_URL }) } as Record<string, unknown>;
  // A built-in article belongs to the built-in words: "A user journey" is chosen for "user ",
  // "An XY chart" for "XY chart". New words get one chosen for them, unless given.
  if (before !== undefined) delete merged.article;
  if (label !== undefined) delete merged.labelArticle;
  for (const field of FIELDS) if (given[field] !== undefined) merged[field] = given[field];
  merged.labelArticle ??= articleFor(merged.label as string);
  return merged as unknown as CaptionType;
}

/**
 * A key `diagramMeta` can produce: it splits the first line at whitespace and at `( { : ;`,
 * and keys by the part before the first `-`.
 */
function checkKey(name: string): string {
  if (name.trim() === '' || /[\s({:;]/.test(name)) {
    fail(`.types key "${name}" cannot be a diagram keyword: it is empty or has a space or ( { : ;`);
  }
  const key = typeKey(name);
  if (!key) fail(`.types key "${name}" has nothing before its first "-"`);
  return key;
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
      captionWording: brand({ mermaidLink: true, types: BUILT_IN_TYPES }),
    };
  }
  if (!isObject(option)) fail(' must be a boolean or an object');
  const { mermaidLink, types } = option;
  if (mermaidLink !== undefined && typeof mermaidLink !== 'boolean') {
    fail('.mermaidLink must be a boolean');
  }
  if (types !== undefined && !isObject(types)) fail('.types must be an object');
  // Own properties only, set with fromEntries so a `__proto__` key stays an ordinary key.
  const named = new Map<string, string>();
  const entries = Object.entries(types ?? {}).map(([name, given]) => {
    const key = checkKey(name);
    const other = named.get(key);
    if (other !== undefined) {
      fail(`.types has both "${other}" and "${name}", which name the same type`);
    }
    named.set(key, name);
    return [key, resolveType(key, name, given)] as const;
  });
  return {
    captions: true,
    captionWording: brand({
      mermaidLink: mermaidLink ?? true,
      types: Object.fromEntries([...Object.entries(BUILT_IN_TYPES), ...entries]),
    }),
  };
}

function brand(wording: CaptionWording): CaptionWording {
  RESOLVED.add(wording);
  return wording;
}
