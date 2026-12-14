/**
 * Map a mermaid diagram's leading keyword to:
 * - `label`: a spoken name for the diagram ("kanban board"), used for the
 *   Enlarge button's accessible name;
 * - `before` / `after`: words placed around the keyword in the caption, so the
 *   exact keyword shows as code while the caption stays descriptive
 *   ("A `kanban` board in Mermaid", "A user `journey` in Mermaid");
 * - `slug`: its Mermaid syntax-reference page (https://mermaid.js.org/syntax/<slug>.html).
 *
 * Shared by the Markdown adapters (through `buildFigure` in figure.ts) and the
 * `<MermaidDiagram>` component (src/components/MermaidDiagram.astro), so both produce
 * identical captions.
 */
interface DiagramType {
  label: string;
  slug: string;
  before?: string;
  after?: string;
  /** Override "A"/"An" when the first letter misleads ("user", "xychart"). */
  article?: 'A' | 'An';
  /** The same for the spoken label ("user journey", "XY chart"). */
  spokenArticle?: 'A' | 'An';
}

const DIAGRAM_TYPES: Record<string, DiagramType> = {
  flowchart: { label: 'flowchart', slug: 'flowchart' },
  graph: { label: 'flowchart', slug: 'flowchart', after: ' flowchart' },
  sequencediagram: { label: 'sequence diagram', slug: 'sequenceDiagram' },
  classdiagram: { label: 'class diagram', slug: 'classDiagram' },
  statediagram: { label: 'state diagram', slug: 'stateDiagram' },
  erdiagram: { label: 'entity-relationship diagram', slug: 'entityRelationshipDiagram' },
  journey: {
    label: 'user journey',
    slug: 'userJourney',
    before: 'user ',
    article: 'A',
    spokenArticle: 'A',
  },
  gantt: { label: 'Gantt chart', slug: 'gantt', after: ' chart' },
  pie: { label: 'pie chart', slug: 'pie', after: ' chart' },
  quadrantchart: { label: 'quadrant chart', slug: 'quadrantChart' },
  requirementdiagram: { label: 'requirement diagram', slug: 'requirementDiagram' },
  gitgraph: { label: 'Git graph', slug: 'gitgraph' },
  c4context: { label: 'C4 diagram', slug: 'c4', after: ' diagram' },
  c4container: { label: 'C4 diagram', slug: 'c4', after: ' diagram' },
  c4component: { label: 'C4 diagram', slug: 'c4', after: ' diagram' },
  c4dynamic: { label: 'C4 diagram', slug: 'c4', after: ' diagram' },
  c4deployment: { label: 'C4 diagram', slug: 'c4', after: ' diagram' },
  mindmap: { label: 'mindmap', slug: 'mindmap' },
  timeline: { label: 'timeline', slug: 'timeline' },
  zenuml: { label: 'ZenUML sequence diagram', slug: 'zenuml', after: ' sequence diagram' },
  sankey: { label: 'Sankey diagram', slug: 'sankey', after: ' diagram' },
  xychart: {
    label: 'XY chart',
    slug: 'xyChart',
    after: ' chart',
    article: 'An',
    spokenArticle: 'An',
  },
  block: { label: 'block diagram', slug: 'block', after: ' diagram' },
  packet: { label: 'packet diagram', slug: 'packet', after: ' diagram' },
  kanban: { label: 'kanban board', slug: 'kanban', after: ' board' },
  architecture: { label: 'architecture diagram', slug: 'architecture', after: ' diagram' },
  radar: { label: 'radar chart', slug: 'radar', after: ' chart' },
  treemap: { label: 'treemap', slug: 'treemap' },
};

const SYNTAX_REFERENCE_URL = 'https://mermaid.js.org/intro/syntax-reference.html';

export interface DiagramMeta {
  /** Spoken name, for the Enlarge button. */
  label: string;
  docUrl: string;
  /** "A" or "An", for the caption's first visible word. */
  article: 'A' | 'An';
  /** Caption words before the keyword, e.g. "user ". */
  before: string;
  /** The exact keyword from the source (shown as code), or "" for an unknown type. */
  keyword: string;
  /** Caption words after the keyword, e.g. " board". */
  after: string;
}

const UNKNOWN: DiagramMeta = {
  label: 'diagram',
  docUrl: SYNTAX_REFERENCE_URL,
  article: 'A',
  before: '',
  keyword: '',
  after: '',
};

function articleFor(word: string): 'A' | 'An' {
  return /^[aeiou]/i.test(word) ? 'An' : 'A';
}

/**
 * The source's lines after a leading YAML frontmatter block (`---` ... `---`), which Mermaid
 * reads as config. Undefined when the block is never closed.
 */
function linesAfterFrontmatter(source: string): string[] | undefined {
  const lines = source.split('\n');
  const first = lines.findIndex((line) => line.trim() !== '');
  if (first === -1 || lines[first]!.trim() !== '---') return lines;
  const close = lines.findIndex((line, i) => i > first && line.trim() === '---');
  return close === -1 ? undefined : lines.slice(close + 1);
}

/** Resolve caption parts and the doc URL from mermaid source's first real line. */
export function diagramMeta(source: string): DiagramMeta {
  const lines = linesAfterFrontmatter(source);
  if (!lines) return UNKNOWN;
  for (const raw of lines) {
    const line = raw.trim();
    // Skip blank lines and `%%{init}%%` directives / `%%` comments.
    if (!line || line.startsWith('%%')) continue;
    // The keyword as written (`stateDiagram-v2`, `xychart-beta`), and its base
    // name for the lookup (`statediagram`, `xychart`).
    const keyword = line.split(/[\s({:;]/)[0] ?? '';
    const name = keyword.split('-')[0]?.toLowerCase() ?? '';
    // Own keys only: `constructor` or `__proto__` must not find Object.prototype's members.
    if (!Object.hasOwn(DIAGRAM_TYPES, name)) return UNKNOWN;
    const type = DIAGRAM_TYPES[name]!;
    const before = type.before ?? '';
    return {
      label: type.label,
      docUrl: `https://mermaid.js.org/syntax/${type.slug}.html`,
      article: type.article ?? articleFor(before || keyword),
      before,
      keyword,
      after: type.after ?? '',
    };
  }
  return UNKNOWN;
}

/**
 * Attributes of the button that opens a diagram in the lightbox (see src/client/lightbox.ts),
 * named after the diagram's type. The button sits in the diagram's top-right corner and stays
 * hidden until Mermaid has drawn the diagram; its icon comes from CSS. Plain attribute names,
 * so `buildFigure` can pass them to the Markdown processors as `hProperties` and the
 * `<MermaidDiagram>` component can spread them onto a `<button>`. Both escape the values
 * themselves.
 */
export function enlargeButtonAttributes(label: string): Record<string, string> {
  return {
    type: 'button',
    class: 'mermaid-enlarge',
    'aria-haspopup': 'dialog',
    'data-label': label,
    'aria-label': `Enlarge ${label}`,
  };
}

/** Labels whose first letter gives the wrong article ("a user journey", "an XY chart"). */
const SPOKEN_ARTICLES = new Map(
  Object.values(DIAGRAM_TYPES).flatMap((type) =>
    type.spokenArticle ? [[type.label, type.spokenArticle] as const] : [],
  ),
);

/**
 * The diagram named in words, with its article: "A sequence diagram", "An XY chart", "A
 * diagram". For feed alt text and link text, where the keyword cannot be shown as code.
 */
export function spokenText(meta: DiagramMeta): string {
  const article = SPOKEN_ARTICLES.get(meta.label) ?? articleFor(meta.label);
  return `${article} ${meta.label}`;
}

/**
 * Accessible name and description declared in the source with `accTitle:` and
 * `accDescr:` (single line, or a `{ ... }` block), joined with ". ".
 * Returns undefined when the source declares neither.
 */
export function accessibleText(source: string): string | undefined {
  const title = /^\s*accTitle\s*:(.*)$/m.exec(source)?.[1];
  const description =
    /^\s*accDescr\s*\{([^}]*)\}/m.exec(source)?.[1] ?? /^\s*accDescr\s*:(.*)$/m.exec(source)?.[1];
  const parts = [title, description]
    .map((part) => part?.replace(/\s+/g, ' ').trim())
    .filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join('. ') : undefined;
}
