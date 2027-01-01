'use strict';
const FAMILY = 'pwa-links-mobile-', CACHE = FAMILY + '9';
const pages = new Set(['/links/', '/links/index.html', '/links/telegram.html']);
const assets = new Set(['/page-reader.js','/legal.html','/legal-en.html',
  '/links/pwa-192.png', '/links/pwa-512.png', '/links/app.webmanifest',
  '/links/mobile-register.js', '/links/utm.js', '/links/qrcode.js',
  '/mobile-offer.css', '/mobile-offer.js', '/assets/developer-credit.css', '/assets/developer-credit.js'
]);

// Keep a single, anonymous shell per entry point. The page reads location.search.
function publicRequest(path) {
  return new Request(new URL(path, self.location.origin), {
    mode: 'same-origin', credentials: 'omit', cache: 'no-store',
    redirect: 'error', referrerPolicy: 'no-referrer'
  });
}
function cacheable(response) {
  return response.status === 200 && response.type === 'basic' && !response.redirected &&
    !/private|no-store/i.test(response.headers.get('cache-control') || '') &&
    !/(?:^|,)\s*(?:\*|cookie|authorization)\s*(?:,|$)/i.test(response.headers.get('vary') || '');
}

self.addEventListener('install', event => event.waitUntil((async () => {
  // Write anonymous, fixed files only at install time. Bump CACHE with the shell.
  const files = await Promise.all(['/links/', '/links/telegram.html', ...assets].map(async path => {
    const key = publicRequest(path);
    const response = await fetch(key);
    if (!cacheable(response)) throw new Error('Cannot precache ' + path);
    return [key, response];
  }));
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(([key, response]) => cache.put(key, response)));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith(FAMILY) && name !== CACHE) await caches.delete(name);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const {origin, pathname, search} = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  const page = request.mode === 'navigate' && pages.has(pathname);
  const asset = assets.has(pathname) && !search;
  const languageOnly = !search || search === '?lang=en' || search === '?lang=ru';
  if ((!asset && !(page && languageOnly)) || request.headers.has('authorization') ||
      request.headers.has('range') || request.cache === 'no-store') {
    // No Cache Storage access, even as a fallback for a mixed query.
    event.respondWith(fetch(request, {cache: 'no-store'}));
    return;
  }

  const key = publicRequest(pathname === '/links/index.html' ? '/links/' : pathname);
  event.respondWith((async () => {
    try {
      // Keep the verified offline copy independent of runtime responses.
      return await fetch(key);
    } catch {
      const previous = await caches.match(key, {cacheName: CACHE});
      if (previous) return previous;
      if (!page) return Response.error();
      const en = search === '?lang=en';
      const retry = pathname + (languageOnly ? search : '');
      return new Response(`<!doctype html><html lang="${en ? 'en' : 'ru'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AELITA Links</title><main><h1>AELITA Links</h1><p>${en ? 'You are offline. Reconnect and retry.' : 'Нет связи. Подключитесь к интернету и откройте страницу ещё раз.'}</p><a href="${retry}">${en ? 'Retry' : 'Повторить'}</a></main></html>`, {
        status: 503, headers: {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'}
      });
    }
  })());
});
