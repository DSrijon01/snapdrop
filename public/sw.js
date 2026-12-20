const CACHE_NAME = 'street-sync-cache-v5';

const STATIC_ASSETS = [
  '/manifest.json',
  '/favicon.ico',
  '/logo.png',
  '/logo-dark-blue.png',
  '/ss-loader-blue.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/maskable-icon-512x512.png'
];

// Per-client cooldown so stale-asset 404 recovery can never cause a reload loop
const lastClientRecoveryAt = new Map();
const RECOVERY_COOLDOWN_MS = 20000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Purging old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

async function recoverStaleClient(clientId) {
  if (!clientId) return;
  const now = Date.now();
  const prev = lastClientRecoveryAt.get(clientId) || 0;
  if (now - prev < RECOVERY_COOLDOWN_MS) return;
  lastClientRecoveryAt.set(clientId, now);

  try {
    const client = await self.clients.get(clientId);
    if (!client || !client.url) return;

    // Notify client first (modern builds run their own clean cache-busted replace)
    try {
      client.postMessage({ type: 'STALE_DEPLOYMENT_DETECTED' });
    } catch {}

    // Also actively navigate stale tabs whose old JS chunks 404'd before React could boot
    const target = new URL(client.url);
    target.searchParams.set('_ss_r', String(now));
    if (typeof client.navigate === 'function') {
      await client.navigate(target.toString());
    }
  } catch (err) {
    console.warn('[SW] Stale client recovery note:', err);
  }
}

self.addEventListener('fetch', (event) => {
  // Only handle GET requests (never interfere with Next.js 16 HEAD prefetches or POST/RPC calls)
  if (event.request.method !== 'GET') {
    return;
  }

  const url = new URL(event.request.url);

  // Never intercept cross-origin traffic, APIs, RPCs, or WebSockets
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api') ||
    url.protocol.startsWith('ws')
  ) {
    return;
  }

  // 1. Navigation / HTML documents: NEVER serve from CacheStorage, and bypass
  // iOS Chrome / WKWebView sticky HTTP disk cache via conditional network revalidation.
  if (
    event.request.mode === 'navigate' ||
    event.request.destination === 'document'
  ) {
    event.respondWith(
      fetch(
        new Request(event.request.url, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-cache',
          redirect: 'follow',
        })
      ).catch(() => fetch(event.request))
    );
    return;
  }

  // 2. Next.js build assets (CSS & JS chunks): pass straight to network (never cache),
  // but if GitHub Pages returns 404 because this tab holds stale pre-deploy HTML,
  // self-heal the tab automatically even if React failed to boot.
  if (
    url.pathname.startsWith('/_next/static/css/') ||
    url.pathname.startsWith('/_next/static/chunks/')
  ) {
    event.respondWith(
      fetch(event.request).then((response) => {
        if (response && response.status === 404 && event.clientId) {
          event.waitUntil(recoverStaleClient(event.clientId));
        }
        return response;
      })
    );
    return;
  }

  // Leave all other /_next/ requests (e.g., RSC .txt payloads) untouched
  if (url.pathname.startsWith('/_next/')) {
    return;
  }

  // 3. Only cache known static image/manifest assets
  const isStaticAsset = STATIC_ASSETS.some((asset) => url.pathname === asset);
  if (!isStaticAsset) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'PURGE_CACHE') {
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
  }
});
