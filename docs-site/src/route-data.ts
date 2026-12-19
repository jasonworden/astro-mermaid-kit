import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

// The 404 page answers for every missing address, so it is kept out of search results and given
// no canonical address of its own. Crawlers still follow its links.
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  if (route.id !== '404') return;
  route.head = route.head.filter(
    ({ tag, attrs }) =>
      !(tag === 'link' && attrs?.rel === 'canonical') &&
      !(tag === 'meta' && attrs?.property === 'og:url'),
  );
  route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex, follow' } });
});
