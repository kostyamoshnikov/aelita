// AELITA · Only anonymous, explicitly listed files may enter the public cache.
// Bump the suffix whenever the shell or its assets change.
const SITE_VERSION = 256;
const MOBILE_ADDON_VERSION='desk-v1102-vk1101-mobile-m1-editor-e1-events-e2-bot-b1-crm-events-directory-r18b-v1068-smm1085-nav1-v1092-ticket-notice-20261211-checkout-whiplash-20261212-miniapps-agenda-channel-crew-menu-notice-off-20261212-seo1217-public1-interest1812-viewer1-postpone2012-pack1110-local-1112-tickets-1113-crm-1114-1115-forms-checkout-ru-en-1-1116-r1-mobile-download-2-checkout1117-apk11-editor1-orgculture-credit1';
const CACHE_NAME = `aelita-v${SITE_VERSION}-${MOBILE_ADDON_VERSION}-legal1230-public-offline1-reader2-privacy2-layout3-lang4`;
const STATIC_CACHE = `aelita-static-v${SITE_VERSION}-${MOBILE_ADDON_VERSION}-legal1230-public-offline1-reader2-privacy2-layout3-lang4`;

// Страницы и ресурсы для предварительного кэширования при установке
const PRECACHE_URLS = [
  '/page-reader.js',
  '/legal.html', '/legal-en.html',
  '/assets/developer-credit.css',
  '/assets/developer-credit.js',
  '/',
  '/tickets/', // Public schedule only. No checkout, ticket link or query string.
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

// Deny by default, including all unlisted routes, files and query strings.
const personal = /^\/(?:en\/)?(?:account|ticket|tickets-buy|ticket-refund|tickets-scan|events-scan|matrix-online|event-online|online-invitation|free-online-access|sale-notice|gift-card|programs|book-concierge|community|book-space|random|api|payments|admin|links|vk)(?:\/|$)/i;
const inventory = new Map();
for (const path of [...PRECACHE_URLS, ...PUBLIC_EXTRAS]) {
  const u = new URL(path, self.location.origin);
  if (u.origin !== self.location.origin || personal.test(u.pathname) ||
      u.hash || (u.search && !/^\/assets\/[^?]+\?v=[a-z0-9._-]+$/i.test(path))) {
    throw new Error('Invalid public manifest entry');
  }
  inventory.set(u.href, path);
}

function safeResponse(response, url) {
  if (!response || response.status !== 200 || response.redirected ||
      response.type !== 'basic' || response.url !== url ||
      /private|no-store|no-cache/i.test(response.headers.get('cache-control') || '') ||
      /cookie|authorization|\*/i.test(response.headers.get('vary') || '') ||
      response.headers.has('content-disposition') || response.headers.has('content-range')) return false;
  const path = new URL(url).pathname;
  const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (/\/$|\.html$/.test(path)) return mime === 'text/html';
  if (path.endsWith('.js')) return /^(text|application)\/(java|ecma)script$/.test(mime);
  if (path.endsWith('.css')) return mime === 'text/css';
  if (path.endsWith('.json')) return /^application\/(manifest\+)?json$/.test(mime);
  if (path.endsWith('.woff2')) return /^(font\/woff2|application\/(font-woff2|octet-stream))$/.test(mime);
  return /\.(ico|png)$/.test(path) && mime.startsWith('image/');
}

async function seed(cache, url) {
  // Never reuse a navigation request, cookies, user headers or a cached HTTP response.
  const key = new Request(url, {credentials:'omit', cache:'no-store', redirect:'error',
    referrerPolicy:'no-referrer', mode:'same-origin'});
  const response = await fetch(key, typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? {signal:AbortSignal.timeout(15000)} : {});
  if (!safeResponse(response, url)) return;
  await cache.put(key, response);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // An optional missing asset must not block removal of a legacy private cache.
    try {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.allSettled(Array.from(inventory.keys(), url => seed(cache, url)));
    } catch (_) { /* no persistent storage: network only */ }
    await self.skipWaiting();
  })());
});

function publicKey(request) {
  return request.method === 'GET' && inventory.has(request.url) &&
    !['authorization','proxy-authorization','range','x-api-key','x-auth-token','cookie']
      .some(name => request.headers.has(name));
}

async function sweep(activating) {
  for (const name of await caches.keys()) {
    if (!/^aelita-(?:static-)?v\d+(?:-|$)/.test(name)) continue;
    // Logout must not remove a newer worker's staging cache.
    if (name === CACHE_NAME || (activating && name !== STATIC_CACHE)) { await caches.delete(name); continue; }
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      if (!publicKey(key) || !safeResponse(await cache.match(key), key.url)) {
        await cache.delete(key, {ignoreVary:true});
      }
    }
  }
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try { await sweep(true); } catch (_) { /* storage disabled; no legacy reads */ }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'AELITA_CUSTOMER_LOGOUT') event.waitUntil(sweep(false));
});

async function saved(url) {
  try {
    const cache = await caches.open(STATIC_CACHE);
    const response = await cache.match(url);
    if (safeResponse(response, url)) return response;
  } catch (_) {}
  return null;
}

function offline(request) {
  const url = new URL(request.url);
  const en = /^\/en(?:\/|$)/i.test(url.pathname) || url.searchParams.get('lang') === 'en';
  const msg = en ? 'You’re offline. Reconnect to check your account or order.' :
    'Нет подключения к интернету. Для проверки заказа или входа нужна связь.';
  return new Response('<!doctype html><html lang="'+(en?'en':'ru')+'"><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>AELITA</title>'+
    '<main><h1>AELITA</h1><p>'+msg+'</p></main></html>', {
      status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
        'Referrer-Policy':'no-referrer',"Content-Security-Policy":"default-src 'none'"}});
}

async function serve(request, allow) {
  const nav = request.mode === 'navigate';
  const page = /\/$|\.html$/.test(new URL(request.url).pathname);
  if (allow && !nav && !page && request.cache === 'default') {
    const hit = await saved(request.url);
    if (hit) return hit;
  }
  try {
    // No runtime writes. In particular never clone a personalized response.
    const response = await fetch(request, {cache:'no-store'});
    if (allow && !safeResponse(response, request.url)) {
      try { await (await caches.open(STATIC_CACHE)).delete(request.url, {ignoreVary:true}); } catch (_) {}
    }
    return response;
  } catch (_) {
    if (allow) {
      const hit = await saved(request.url);
      if (hit) return hit;
    }
    return nav ? offline(request) : Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  const u = new URL(request.url);
  if (u.origin === 'https://api.aelita-production.ru') {
    event.respondWith(fetch(request, {cache:'no-store'}));
    return;
  }
  if (u.origin !== self.location.origin) return;
  const allow = publicKey(request) && !personal.test(u.pathname) &&
    !['no-store','only-if-cached'].includes(request.cache) &&
    !/no-store/i.test(request.headers.get('cache-control') || '');
  event.respondWith(serve(request, allow));
});
