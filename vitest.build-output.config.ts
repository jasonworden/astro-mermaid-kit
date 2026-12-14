import { defineConfig } from 'vitest/config';

// Checks each fixture's built dist/, so it runs after `pnpm build:fixtures`.
export default defineConfig({
  test: {
    include: ['tests/build-output/**/*.test.ts'],
    // Some test files build fixtures again. Two builds of one fixture at once would share its
    // `.astro/` folder, where Astro writes prerender chunks, so the files take turns.
    fileParallelism: false,
  },
});
