import rss from '@astrojs/rss';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getCollection, render } from 'astro:content';
import { feedHtml } from '@merfolk-js/astro-mermaid-kit/feed';

// The blog's feed route: each post's full HTML, with its diagrams swapped for images.
export const GET = async () => {
  const posts = await getCollection('blog');
  const container = await AstroContainer.create();
  // The site's root URL, base included: `https://example.test/docs/`.
  const root = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'), import.meta.env.SITE);

  return rss({
    title: 'Fixture blog',
    description: 'Posts with diagrams, for the feed tests.',
    site: root.href,
    items: await Promise.all(
      posts.map(async (post) => {
        const link = new URL(`blog/${post.id}/`, root).href;
        const { Content } = await render(post);
        return {
          title: post.data.title,
          description: post.data.description,
          pubDate: post.data.pubDate,
          link,
          content: await feedHtml(await container.renderToString(Content), { url: link }),
        };
      }),
    ),
  });
};
