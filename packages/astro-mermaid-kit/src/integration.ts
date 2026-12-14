import type { AstroIntegration } from 'astro';
import type { MdastPluginDefinition } from 'satteri';

/** Options for `mermaidKit()`. Filled in as features land. */
export interface MermaidKitOptions {}

/**
 * Placeholder Sätteri plugin that proves the wiring: it turns a `mermaid` fence into a
 * `<pre class="mermaid">` so no highlighter touches it. Replaced by the real adapter later.
 */
function placeholderMermaidPlugin(): MdastPluginDefinition {
  return {
    name: 'astro-mermaid-kit',
    code(node, ctx) {
      if (node.lang !== 'mermaid') return;
      ctx.replaceNode(node, {
        type: 'mermaid-pre',
        data: { hName: 'pre', hProperties: { class: 'mermaid' } },
        children: [{ type: 'mermaid-source', value: node.value }],
      });
    },
  };
}

export function mermaidKit(_options: MermaidKitOptions = {}): AstroIntegration {
  return {
    name: 'astro-mermaid-kit',
    hooks: {
      'astro:config:setup': ({ config }) => {
        const processor = config.markdown.processor;
        if (processor?.name !== 'satteri') return;
        // The renderer reads these arrays when it is created, after this hook, so adding to
        // them here takes effect. Keep the reference: do not replace the options object.
        const options = processor.options as { mdastPlugins?: unknown[] };
        options.mdastPlugins ??= [];
        options.mdastPlugins.unshift(placeholderMermaidPlugin());
      },
    },
  };
}
