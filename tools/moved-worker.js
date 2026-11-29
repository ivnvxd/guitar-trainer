// The sites moved from ivnv.dev to ivnv.io. This small Cloudflare Worker answers at the old addresses, for example
// guitar.ivnv.dev. It is not part of the site: paste it into a new Worker and give that Worker the old address.
//
// It sends every request to the same page at the new address, with a permanent redirect (301). The part of a link
// after # stays with the browser, so an old link to a page of the Library opens that page at the new address.
//
// One file is an exception: /sw.js. A browser that knows the old site keeps a service worker for it, which shows
// the stored copy of the site when the network gives no good answer. A redirect is no good answer to it, so that
// browser would show the old stored site for ever. When the visitor comes back, the browser asks for /sw.js again.
// It gets the one below, which deletes the stored copy, removes itself and loads the page again. That load has no
// service worker in its way and follows the redirect.
const GONE = `// This site moved. Remove the stored copy and this service worker, then load the page again.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) await caches.delete(key);
  await self.registration.unregister();
  for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) { try { await client.navigate(client.url); } catch (e) { /* the next visit follows the redirect */ } }
})()));
`;

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/sw.js') return new Response(GONE, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' } });
    const host = url.hostname === 'ivnv.dev' ? 'ivnv.io' : url.hostname.replace(/\.ivnv\.dev$/, '.ivnv.io');
    // Another address, such as the workers.dev one of this Worker, has no new place: no redirect to itself.
    if (host === url.hostname) return new Response('This address has no site.', { status: 404 });
    url.hostname = host;
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
};
