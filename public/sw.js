/* Hifz Reader service worker — hand-written, no dependencies.
 *
 *  /fonts/**, /data/**     cache-first   (immutable Quran text and fonts; versioned cache name)
 *  page fonts from the Quran Foundation CDN (NEXT_PUBLIC_FONT_BASE builds): cache-first too
 *  navigations (HTML)      network-first, falling back to the cached copy of the same path
 *  /_next/static/**        stale-while-revalidate (content-hashed build output)
 *  other same-origin GET   network-first with cache fallback (RSC payloads, manifest, icons)
 *
 * HTML is never served cache-first, so a new deploy is picked up on the next online load.
 * Bump VERSION when the Quran data or fonts change; old caches are deleted on activate.
 */
const VERSION = 'v2'; // v2: surah files carry Uthmanic Hafs text
const ASSETS = `hifz-assets-${VERSION}`;
const STATIC = `hifz-static-${VERSION}`;
const PAGES = `hifz-pages-${VERSION}`;
const KEEP = [ASSETS, STATIC, PAGES];
const SHELL = ['/', '/progress', '/mistakes', '/sessions'];

const isAsset = (p) => p.startsWith('/fonts/') || p.startsWith('/data/');
/** Cross-origin font hosts a build may load page fonts from (CORS responses, immutable files). */
const FONT_ORIGINS = ['https://verses.quran.foundation'];
const isCdnFont = (url) => FONT_ORIGINS.includes(url.origin) && url.pathname.startsWith('/fonts/');
const isStatic = (p) => p.startsWith('/_next/static/');

/** "/progress.html", "/progress/", "/index.html" -> "/progress", "/" */
function pageKey(url) {
  let p = url.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return new URL(p || '/', url.origin).href;
}

/** Only complete, successful same-origin (or CORS, for CDN fonts) responses are stored. A redirected
 *  response is re-wrapped: browsers refuse to answer a navigation with a `redirected` response. */
async function storable(res) {
  if (!res || !res.ok || res.status !== 200 || (res.type !== 'basic' && res.type !== 'cors')) return null;
  if (!res.redirected) return res.clone();
  const body = await res.clone().blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function put(cacheName, key, res) {
  const copy = await storable(res);
  if (!copy) return;
  const cache = await caches.open(cacheName);
  await cache.put(key, copy);
}

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  await put(ASSETS, req, res).catch(() => undefined);
  return res;
}

async function staleWhileRevalidate(event, req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  const refresh = fetch(req)
    .then(async (res) => {
      await put(STATIC, req, res).catch(() => undefined);
      return res;
    });
  if (hit) {
    event.waitUntil(refresh.catch(() => undefined));
    return hit;
  }
  return refresh;
}

function offlinePage() {
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Offline · Hifz Reader</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;' +
    'font:15px/1.6 system-ui,sans-serif;background:#f7f3ea;color:#1f1b16}@media(prefers-color-scheme:dark){body{background:#0b0b0c;color:#ece8df}}' +
    'p{max-width:22rem;padding:0 1.5rem;text-align:center}</style></head><body><p>You are offline and this screen has not been saved yet. ' +
    'Reconnect once and it will open offline next time.</p></body></html>';
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function navigate(event, req) {
  const key = pageKey(new URL(req.url));
  try {
    const res = await fetch(req);
    if (res.ok) event.waitUntil(put(PAGES, key, res).catch(() => undefined));
    return res;
  } catch (err) {
    const hit = await caches.match(key, { ignoreSearch: true, cacheName: PAGES });
    if (hit) return hit;
    return offlinePage();
  }
}

async function networkFirst(event, req) {
  try {
    const res = await fetch(req);
    if (res.ok) event.waitUntil(put(PAGES, req, res).catch(() => undefined));
    return res;
  } catch (err) {
    const hit = (await caches.match(req, { cacheName: PAGES })) || (await caches.match(req, { cacheName: PAGES, ignoreSearch: true }));
    if (hit) return hit;
    throw err;
  }
}

/** Caches `urls` into `cacheName`, skipping ones already there; failures are ignored. */
async function warm(cacheName, urls) {
  const cache = await caches.open(cacheName);
  for (const href of urls) {
    try {
      if (await cache.match(href)) continue;
      await put(cacheName, href, await fetch(href));
    } catch {
      // cached later, when the page asks for it
    }
  }
}

// Precache the four screens and the build chunks their HTML references, so every screen opens
// offline after one online visit (the first visit itself is not controlled by the worker yet).
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGES);
      const chunks = new Set();
      await Promise.all(
        SHELL.map(async (path) => {
          try {
            const res = await fetch(path, { cache: 'no-cache' });
            const copy = await storable(res);
            if (!copy) return;
            const html = await res.text();
            await cache.put(new URL(path, self.location.origin).href, copy);
            for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) chunks.add(new URL(m[0], self.location.origin).href);
          } catch {
            // offline during install: the page is cached on its next online visit instead
          }
        }),
      );
      await warm(STATIC, [...chunks].slice(0, 200));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('hifz-') && !KEEP.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

// The page posts the static URLs it loaded before this worker controlled it.
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'warm' || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      for (const raw of data.urls.slice(0, 300)) {
        if (typeof raw !== 'string') continue;
        let url;
        try {
          url = new URL(raw, self.location.origin);
        } catch {
          continue;
        }
        if (url.origin !== self.location.origin) continue;
        const name = isAsset(url.pathname) ? ASSETS : isStatic(url.pathname) ? STATIC : null;
        if (name) await warm(name, [url.href]);
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (isCdnFont(url)) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;
  if (url.pathname === '/sw.js') return;

  if (req.mode === 'navigate') {
    event.respondWith(navigate(event, req));
  } else if (isAsset(url.pathname)) {
    event.respondWith(cacheFirst(req));
  } else if (isStatic(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event, req));
  } else {
    event.respondWith(networkFirst(event, req));
  }
});
