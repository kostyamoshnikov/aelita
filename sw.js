// ── AELITA PRODUCTION · Service Worker ──────────────────────────
// Стратегия: Cache First для статики, Network First для HTML страниц
//
// ⚠️ При каждой правке сайта (новый aelita-vN) — бампать номер версии
// в CACHE_NAME/STATIC_CACHE ниже на тот же N. Раньше это правило не
// соблюдалось (CACHE_NAME оставался 'aelita-v1' с самого первого
// релиза) — из-за этого cache-first для style.css/main.js не имел
// реального механизма инвалидации, и вернувшиеся пользователи могли
// сколько угодно долго видеть старые стили. Теперь стили/скрипты
// подключаются с `?v=N` (см. Site/README.md), а версия SW-кэша
// синхронизирована с этим же N.

const SITE_VERSION = 255;
const MOBILE_ADDON_VERSION='desk-v1102-vk1101-mobile-m1-editor-e1-events-e2-bot-b1-crm-events-directory-r18b-v1068-smm1085-nav1-v1092-ticket-notice-20261211-checkout-whiplash-20261212-miniapps-agenda-channel-crew-menu-notice-off-20261212-seo1217-public1-interest1812-viewer1-postpone2012-pack1110-local-1112-tickets-1113-crm-1114-1115-forms-checkout-ru-en-1-1116-r1-mobile-download-2-checkout1117-apk11-editor1-orgculture-credit1';
const CACHE_NAME = `aelita-v${SITE_VERSION}-${MOBILE_ADDON_VERSION}-legal1230-public-offline1-reader1`;
const STATIC_CACHE = `aelita-static-v${SITE_VERSION}-${MOBILE_ADDON_VERSION}-legal1230-public-offline1-reader1`;

// Страницы и ресурсы для предварительного кэширования при установке
const PRECACHE_URLS = [
  '/page-reader.js',
  '/legal.html', '/legal-en.html',
  '/assets/developer-credit.css',
  '/assets/developer-credit.js',
  '/',
  '/tickets/',
  '/en/',
  '/en/tickets/',
  '/projects/',
  '/iov/',
  '/porfiriy/',
  '/tochkacuire/',
  '/about/',
  '/contacts/',
  '/offline.html',
  '/manifest.json',
  '/favicon.ico',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  `/assets/style.css?v=${SITE_VERSION}`,
  `/assets/main.js?v=${SITE_VERSION}`,
  `/assets/cookie-consent.css?v=${SITE_VERSION}`,
  `/assets/cookie-consent.js?v=${SITE_VERSION}`,
  `/assets/mobile-priority-m1.css?v=${SITE_VERSION}`,
  `/assets/mobile-files-m1.js?v=${SITE_VERSION}`,
];

const PUBLIC_EXTRAS = [
  "/assets/afisha-gift.css?v=2",
  "/assets/afisha-links.js?v=seo1217",
  "/assets/analytics-events.js?v=tickets-1114",
  "/assets/cinema-landing.css?v=255",
  "/assets/customer-journey.css?v=255",
  "/assets/customer-journey.js?v=255",
  "/assets/event-master-public.css?v=255",
  "/assets/event-master-public.js?v=255",
  "/assets/festival.js?v=postpone2012",
  "/assets/fonts.css?v=255",
  "/assets/fonts/inter-cyrillic-300-normal.woff2",
  "/assets/fonts/inter-cyrillic-400-normal.woff2",
  "/assets/fonts/inter-cyrillic-500-normal.woff2",
  "/assets/fonts/inter-latin-300-normal.woff2",
  "/assets/fonts/inter-latin-400-normal.woff2",
  "/assets/fonts/inter-latin-500-normal.woff2",
  "/assets/fonts/montserrat-cyrillic-200-normal.woff2",
  "/assets/fonts/montserrat-cyrillic-300-normal.woff2",
  "/assets/fonts/montserrat-cyrillic-400-normal.woff2",
  "/assets/fonts/montserrat-cyrillic-500-normal.woff2",
  "/assets/fonts/montserrat-latin-200-normal.woff2",
  "/assets/fonts/montserrat-latin-300-normal.woff2",
  "/assets/fonts/montserrat-latin-400-normal.woff2",
  "/assets/fonts/montserrat-latin-500-normal.woff2",
  "/assets/listings-dec17.css",
  "/assets/newsletter-invite-v742-r3.css",
  "/assets/newsletter-invite-v742-r3.js",
  "/assets/phone-prefix.js?v=255",
  "/assets/schedule-filter-dec17.js",
  "/assets/upcoming-covers.css?v=255",
  "/assets/viewer-help.css?v=1117",
  "/assets/visitor-dec17.css",
  "/mobile-offer.css",
  "/mobile-offer.js"
];

// ── Установка: кэшируем ключевые страницы ───────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(PRECACHE_URLS.map(url => new Request(url, { cache: 'reload' }))))
      .then(async () => {
        const cache = await caches.open(STATIC_CACHE);
        await Promise.allSettled(PUBLIC_EXTRAS.map(path => cache.add(new Request(path,{cache:'reload'}))));
        return self.skipWaiting();
      })
  );
});

// До регистрации /links/mobile-sw.js первый переход может обслужить корневой SW.
const isLinks = path => path === '/links' || path.startsWith('/links/');
async function clearLegacyLinks() {
  for (const name of [CACHE_NAME, STATIC_CACHE]) {
    if (!await caches.has(name)) continue;
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      const url = new URL(key.url);
      if (url.origin === location.origin && isLinks(url.pathname)) await cache.delete(key);
    }
  }
}

// ── Активация: удаляем старые кэши ──────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => /^aelita-(?:static-)?v\d+(?:-|$)/.test(key) &&
            key !== CACHE_NAME && key !== STATIC_CACHE)
          .map(key => caches.delete(key))
      )
    ).then(clearLegacyLinks).then(() => self.clients.claim())
  );
});

// ── Fetch: стратегия по типу ресурса ────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Рабочая область и запросы записи не обслуживаются публичным кэшем.
  if (url.origin !== location.origin || request.method !== 'GET') return;
  if (isLinks(url.pathname)) {
    event.respondWith(fetch(request, {cache: 'no-store'}));
    return;
  }
  // VK launch parameters must never be stored in public caches.
  if (url.pathname === '/vk' || url.pathname.startsWith('/vk/')) {
    event.respondWith(fetch(request, {cache: 'no-store'}));
    return;
  }
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
    event.respondWith(fetch(request, {cache: 'no-store'}));
    return;
  }
  // Publication checks must reach the network. A cached receipt can attest an old release.
  if (url.pathname === '/site-release-v1.json' || url.pathname === '/site-changes-v1.json') {
    event.respondWith(fetch(request, {cache: 'no-store'}));
    return;
  }
  if (/^\/(?:en\/)?free-online-access(?:\/|$)/.test(url.pathname)) {
    event.respondWith(fetch(request, {cache: 'no-store'})); return;
  }
  // A stale public event catalog must never be used as current ticket data.
  if (url.pathname === '/content/events-v1.json' || url.pathname === '/content/directory-v1.json') {
    event.respondWith(fetch(request, {cache: 'no-store'}));
    return;
  }

  // Never cache personal areas, order returns or URLs with private parameters.
  const personal = /^\/(?:en\/)?(?:account|ticket|tickets-buy|ticket-refund|tickets-scan|events-scan|matrix-online|event-online|online-invitation|sale-notice|api)(?:\/|$)/i.test(url.pathname);
  const parameterized = url.search && !(url.pathname.startsWith('/assets/') &&
    /^\?v=[a-z0-9._-]+$/i.test(url.search));
  if (personal || parameterized || request.headers.has('authorization')) {
    event.respondWith(fetch(request, {cache:'no-store'}).catch(async () => {
      if (request.mode !== 'navigate') return Response.error();
      const shell = await caches.open(STATIC_CACHE);
      return (await shell.match('/offline.html')) || Response.error();
    }));
    return;
  }
  // HTML страницы — Network First (свежий контент важнее)
  if (request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Статика (CSS, JS, иконки, шрифты) — Cache First
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Всё остальное — Network First
  event.respondWith(networkFirst(request));
});

// ── Стратегия: Network First ─────────────────────────────────────
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && !/private|no-store/i.test(response.headers.get('cache-control') || '')) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    // Офлайн-заглушка для HTML
    if (request.headers.get('accept')?.includes('text/html')) {
      // pack-v592 (ревью 07.10): `cache.match(...) || …` — промис всегда
      // «истинный», запасной ответ не срабатывал никогда; и offline.html
      // лежит в STATIC_CACHE (precache), а не в CACHE_NAME. Берём только текущий кэш.
      // Only public, query-free pages from this release. Never turn a return URL into an order receipt.
      const u = new URL(request.url);
      const shell = await caches.open(STATIC_CACHE);
      if (u.origin === self.location.origin && !u.search && u.pathname.endsWith('/') &&
          PRECACHE_URLS.includes(u.pathname)) {
        const saved = await shell.match(u.pathname);
        if (saved) return saved;
      }
      const offline = await shell.match('/offline.html');
      if (offline) return offline;
      return new Response(
        '<html><body style="background:#0B0B0D;color:#E8E6E1;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center"><div><h1 style="font-size:2rem;letter-spacing:.2em">АЭЛИТА</h1><p style="color:#C9B8A3">Нет подключения к интернету</p></div></body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
    return new Response('', { status: 503 });
  }
}

// ── Стратегия: Cache First ────────────────────────────────────────
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && !/private|no-store/i.test(response.headers.get('cache-control') || '')) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('', { status: 503 });
  }
}
