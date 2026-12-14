import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every fixture builds the same pages, from one copy in fixtures/shared/content.
export const collections = {
  diagrams: defineCollection({
    loader: glob({ base: '../shared/content', pattern: '*.md' }),
    schema: z.object({ title: z.string() }),
  }),
};
