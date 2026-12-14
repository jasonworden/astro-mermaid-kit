import { fileURLToPath } from 'node:url';
import type {
  Custom,
  MdastContent,
  MdastPluginDefinition,
  MdastPluginEntry,
  MdastPluginInstance,
  MdastVisitorContext,
  PluginFactoryContext,
} from 'satteri';
import { buildFigure } from '../figure.js';
import type { FigureNode, FigureOptions, FigureSlots } from '../figure.js';
import type { ResolvedOptions } from '../options.js';

/**
 * The `meta` of the `mermaid` fence left in the source view for Expressive Code. The adapter
 * skips fences carrying it, so the copy is not turned into a second figure.
 */
export const SOURCE_COPY_META = 'diagram-source';

/** Where an invalid fence is. Either part is missing when Sätteri cannot tell. */
export interface InvalidFenceInfo {
  file?: string;
  line?: number;
}

export type AdapterOptions = FigureOptions & {
  validate: ResolvedOptions['validate'];
  /** Asked about each fence when `validate` is on. */
  isValid?: (source: string) => Promise<boolean>;
  /** Called for each fence left as a code block. Defaults to a console warning. */
  onInvalid?: (info: InvalidFenceInfo) => void;
};

/** Sätteri's `code` node. */
type Code = Parameters<NonNullable<MdastPluginInstance['code']>>[0];

const DEFAULTS: AdapterOptions = {
  captions: true,
  lightbox: true,
  sourceView: 'shiki',
  figureClasses: [],
  validate: false,
};

/**
 * The diagram source as a leaf node with a `value`. Sätteri escapes it and keeps its
 * indentation, which a `text` node would lose; indentation is syntax in mindmaps.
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
          // A real code node: Expressive Code reads the language from a `code` node only.
          return [{ type: 'code', lang: 'mermaid', meta: SOURCE_COPY_META, value: source }];
        case 'plain':
          return [preCode(source, [])];
        default:
          return [preCode(source, ['language-mermaid'])];
      }
    },
  };
}

const isDiagramFence = (node: Readonly<Code>): boolean =>
  node.lang === 'mermaid' && node.meta !== SOURCE_COPY_META;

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
 * The Sätteri Markdown plugin: turns each ```mermaid fence into the kit's figure. Registered
 * as a factory so validation can name the file being compiled.
 */
export function satteriMermaid(options: Partial<AdapterOptions> = {}): MdastPluginEntry {
  const o: AdapterOptions = { ...DEFAULTS, ...options };
  const { validate, isValid } = o;
  if (validate !== false && isValid === undefined) {
    throw new Error('astro-mermaid-kit: satteriMermaid needs isValid when validate is on');
  }
  const figureOptions: FigureOptions = {
    captions: o.captions,
    lightbox: o.lightbox,
    sourceView: o.sourceView,
    figureClasses: o.figureClasses,
  };
  const slots = slotsFor(o.sourceView);
  const onInvalid = o.onInvalid ?? warnInvalid;

  const replace = (node: Readonly<Code>, ctx: MdastVisitorContext): void => {
    const figure = buildFigure(node.value, figureOptions, slots);
    ctx.replaceNode(node, figure as Custom[] as MdastContent[]);
  };

  return ({ fileURL }: PluginFactoryContext): MdastPluginDefinition => {
    if (validate === false || isValid === undefined) {
      return {
        name: 'astro-mermaid-kit',
        code(node, ctx) {
          if (isDiagramFence(node)) replace(node, ctx);
        },
      };
    }
    const file = fileURL ? fileURLToPath(fileURL) : undefined;
    return {
      name: 'astro-mermaid-kit',
      options: { position: true },
      async code(node, ctx) {
        if (!isDiagramFence(node)) return;
        if (await isValid(node.value)) {
          replace(node, ctx);
          return;
        }
        const info: InvalidFenceInfo = {};
        if (file !== undefined) info.file = file;
        const line = node.position?.start.line;
        if (line !== undefined) info.line = line;
        if (validate.onInvalid === 'error') {
          throw new Error(`astro-mermaid-kit: invalid mermaid diagram in ${describeFence(info)}`);
        }
        onInvalid(info);
      },
    };
  };
}
