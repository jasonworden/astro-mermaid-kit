import { defineConfig } from 'astro/config';
import mermaidKit from 'astro-mermaid-kit';

export default defineConfig({
  compressHTML: true,
  integrations: [mermaidKit()],
});
