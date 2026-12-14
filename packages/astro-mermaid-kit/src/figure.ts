import { diagramMeta, enlargeButtonAttributes } from './diagram-meta.js';
import type { CaptionWording } from './captions.js';
import type { ResolvedOptions } from './options.js';

/** A Markdown-tree node. `data.hName` / `data.hProperties` turn it into HTML. */
export interface FigureNode {
  type: string;
  [key: string]: unknown;
}

/** The parts of the figure that depend on the pipeline (Sätteri or remark) and highlighter. */
export interface FigureSlots {
  /** The text inside `pre.mermaid`. */
  diagramSource(source: string): FigureNode;
  /** The children of `div.mermaid-source`. */
  sourceView(source: string): FigureNode[];
}

export type FigureOptions = Pick<
  ResolvedOptions,
  'captions' | 'captionWording' | 'lightbox' | 'sourceView' | 'figureClasses'
>;

/** A node that renders as `<tag ...properties>` around its children. */
const element = (
  tag: string,
  properties: Record<string, unknown>,
  children: FigureNode[],
): FigureNode => ({
  type: `mermaid-${tag}`,
  data: { hName: tag, hProperties: properties },
  children,
});

const text = (value: string): FigureNode => ({ type: 'text', value });

const externalLink = (url: string, children: FigureNode[]): FigureNode => ({
  type: 'link',
  url,
  data: { hProperties: { target: '_blank', rel: 'noreferrer noopener' } },
  children,
});

function buildCaption(
  source: string,
  figureClasses: string[],
  wording: CaptionWording,
): FigureNode {
  const { label, docUrl, article, before, keyword, after } = diagramMeta(source, wording.types);
  // "A user `journey`", "A `kanban` board": the exact keyword is code, the words around it
  // keep the caption descriptive. Unknown types read "A diagram".
  const typeText: FigureNode[] = keyword
    ? [
        ...(before ? [text(before)] : []),
        { type: 'inlineCode', value: keyword },
        ...(after ? [text(after)] : []),
      ]
    : [text(label)];
  return {
    type: 'paragraph',
    data: { hProperties: { className: ['mermaid-caption', ...figureClasses] } },
    children: [
      text(`${article} `),
      externalLink(docUrl, typeText),
      ...(wording.mermaidLink
        ? [text(' in '), externalLink('https://mermaid.js.org/intro/', [text('Mermaid')])]
        : []),
    ],
  };
}

/**
 * The nodes that replace a `mermaid` fence: a `div.mermaid-figure` holding the diagram, its
 * Enlarge button and a hidden copy of the source, then a caption paragraph. Each part the
 * options turn off is left out. The markup is built from nodes, never an HTML string, so the
 * pipeline escapes the source.
 */
export function buildFigure(
  source: string,
  options: FigureOptions,
  slots: FigureSlots,
): FigureNode[] {
  const { label } = diagramMeta(source, options.captionWording.types);
  const children: FigureNode[] = [
    element('pre', { className: ['mermaid'], 'data-diagram': source }, [
      slots.diagramSource(source),
    ]),
  ];
  if (options.lightbox) children.push(element('button', enlargeButtonAttributes(label), []));
  // Only the lightbox's </> button shows the source view, so it goes with the lightbox.
  if (options.lightbox && options.sourceView !== false) {
    children.push(
      element('div', { className: ['mermaid-source'], hidden: true }, slots.sourceView(source)),
    );
  }
  const figure = element(
    'div',
    { className: ['mermaid-figure', ...options.figureClasses] },
    children,
  );
  return options.captions
    ? [figure, buildCaption(source, options.figureClasses, options.captionWording)]
    : [figure];
}
