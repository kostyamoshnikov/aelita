'use strict';
const FAMILY = 'pwa-links-mobile-', CACHE = FAMILY + '3';
const pages = new Set(['/links/', '/links/index.html', '/links/telegram.html']);
const assets = new Set([
  '/links/pwa-192.png', '/links/pwa-512.png', '/links/app.webmanifest',
  '/links/mobile-register.js', '/links/utm.js', '/links/qrcode.js',
  '/mobile-offer.css', '/mobile-offer.js'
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
  // Validate the entire release before replacing the previous worker.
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
      const response = await fetch(key);
      if (cacheable(response)) {
        try { await (await caches.open(CACHE)).put(key, response.clone()); } catch {}
      }
      return response;
    } catch {
      const previous = await (await caches.open(CACHE)).match(key);
      if (previous) return previous;
      if (!page) return Response.error();
      return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AELITA Links</title><main><h1>AELITA Links</h1><p>Нет связи. Подключитесь к интернету и откройте страницу ещё раз.</p><p lang="en">You are offline. Reconnect and retry.</p><a href="/links/">Повторить · Retry</a></main></html>', {
        status: 503, headers: {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'}
      });
    }
  })());
});
