import type { Code, Parent, Root } from 'mdast';
import type { Transformer } from 'unified';
import type { VFile } from 'vfile';
import { buildFigure } from '../figure.js';
import type { FigureNode, FigureOptions, FigureSlots } from '../figure.js';
import { SOURCE_COPY_META } from './satteri.js';
import type { AdapterOptions, InvalidFenceInfo } from './satteri.js';

const DEFAULTS: AdapterOptions = {
  captions: true,
  lightbox: true,
  sourceView: 'shiki',
  figureClasses: [],
  validate: false,
};

/**
 * The diagram source as a leaf node with a `value`. remark-rehype turns it into a hast text
 * node as it is. An mdast `text` node would lose the whitespace around its line breaks, and
 * indentation is syntax in mindmaps.
 */
const sourceLeaf = (source: string): FigureNode => ({ type: 'mermaid-source', value: source });

/** `pre > code`, with `language-mermaid` for Astro's Shiki step to highlight. */
const preCode = (source: string, className: string[]): FigureNode => ({
  type: 'mermaid-pre',
  data: { hName: 'pre', hProperties: {} },
  children: [
    {
      type: 'mermaid-code',
      // An array, as the highlighter reads `className` to find the language.
      data: { hName: 'code', hProperties: className.length > 0 ? { className } : {} },
      children: [sourceLeaf(source)],
    },
  ],
});

function slotsFor(sourceView: FigureOptions['sourceView']): FigureSlots {
  return {
    diagramSource: sourceLeaf,
    sourceView: (source) => {
      switch (sourceView) {
        case 'expressive-code':
          // A real `code` node for Expressive Code to render. Marked, so the adapter does not
          // turn the copy into a second figure.
          return [{ type: 'code', lang: 'mermaid', meta: SOURCE_COPY_META, value: source }];
        case 'plain':
          return [preCode(source, [])];
        default:
          return [preCode(source, ['language-mermaid'])];
      }
    },
  };
}

interface Fence {
  parent: Parent;
  code: Code;
}

/** Every diagram fence under `node`, with the parent that holds it, in document order. */
function collect(node: Root | Parent, found: Fence[] = []): Fence[] {
  for (const child of node.children) {
    if (child.type === 'code') {
      if (child.lang === 'mermaid' && child.meta !== SOURCE_COPY_META) {
        found.push({ parent: node, code: child });
      }
    } else if ('children' in child) {
      collect(child as Parent, found);
    }
  }
  return found;
}

function describeFence(info: InvalidFenceInfo): string {
  if (info.file === undefined) return info.line === undefined ? 'a file' : `line ${info.line}`;
  return info.line === undefined ? info.file : `${info.file}:${info.line}`;
}

function warnInvalid(info: InvalidFenceInfo): void {
  console.warn(
    `astro-mermaid-kit: invalid mermaid diagram in ${describeFence(info)}; left as a code block`,
  );
}

/**
 * The remark plugin: turns each ```mermaid fence into the kit's figure. The transformer is
 * async, to ask `isValid` about each fence when `validate` is on.
 */
export function remarkMermaid(options: Partial<AdapterOptions> = {}): Transformer<Root> {
  const o: AdapterOptions = { ...DEFAULTS, ...options };
  const { validate, isValid } = o;
  if (validate !== false && isValid === undefined) {
    throw new Error('astro-mermaid-kit: remarkMermaid needs isValid when validate is on');
  }
  const figureOptions: FigureOptions = {
    captions: o.captions,
    lightbox: o.lightbox,
    sourceView: o.sourceView,
    figureClasses: o.figureClasses,
  };
  const onInvalid = o.onInvalid ?? warnInvalid;

  return async (tree: Root, file: VFile) => {
    const found = collect(tree);
    const keep: boolean[] = [];
    // One at a time: each check can load mermaid.js's parser for the diagram's type.
    for (const { code } of found) {
      if (validate === false || isValid === undefined || (await isValid(code.value))) {
        keep.push(true);
        continue;
      }
      keep.push(false);
      const info: InvalidFenceInfo = {};
      if (file.path) info.file = file.path;
      const line = code.position?.start.line;
      if (line !== undefined) info.line = line;
      if (validate.onInvalid === 'error') {
        throw new Error(`astro-mermaid-kit: invalid mermaid diagram in ${describeFence(info)}`);
      }
      onInvalid(info);
    }
    // Last first, so a replacement never moves a node still to be handled.
    for (let i = found.length - 1; i >= 0; i--) {
      if (!keep[i]) continue;
      const { parent, code } = found[i]!;
      const figure = buildFigure(code.value, figureOptions, slotsFor(o.sourceView));
      parent.children.splice(parent.children.indexOf(code), 1, ...(figure as never[]));
    }
  };
}
