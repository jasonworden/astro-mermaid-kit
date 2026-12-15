import { getCollection } from 'astro:content';
import { feedImagePath } from '@merfolk-js/astro-mermaid-kit/feed';

// What `feedImagePath` gives for each diagram in the blog's posts, read from their Markdown. The
// feed tests check it against the image paths in the feed.
export const GET = async () => {
  const posts = await getCollection('blog');
  const paths = posts.flatMap((post) =>
    [...(post.body ?? '').matchAll(/```mermaid\n([\s\S]*?)\n```/g)].map((match) =>
      feedImagePath(match[1]!),
    ),
  );
  return new Response(JSON.stringify([...new Set(paths)].sort()));
};
