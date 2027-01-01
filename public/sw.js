/* Asfandyar's Desk — service worker.
   App-shell precache, network-first navigations with an offline fallback,
   and a small runtime cache with an explicit allow-list of static paths.
   API calls, range requests (video/audio seeking) and non-GET requests are
   never intercepted. */

const VERSION = 'desk-v5.0.1';
const SHELL = [
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/enhance.css',
  '/enhance.js',
  '/enhance/core.js',
  '/data/portfolio.mjs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' }))));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

const CACHE_FIRST = /^\/(?:_astro\/|fonts\/|icons\/|sounds\/|models\/|bake\/|basis\/|data\/|demos\/[^/]+-poster)/;
const NETWORK_FIRST = /^\/(?:enhance(?:\.css|\.js|\/)|$)/;

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(VERSION);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone()).catch(() => {});
    return fresh;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response('You are offline.', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok && fresh.type === 'basic') {
    const len = Number(fresh.headers.get('content-length') || 0);
    if (!len || len < 4_000_000) cache.put(request, fresh.clone()).catch(() => {});
  }
  return fresh;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (req.headers.has('range')) return;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, '/offline.html'));
    return;
  }
  if (CACHE_FIRST.test(url.pathname)) {
    event.respondWith(cacheFirst(req).catch(() => new Response('', { status: 504 })));
    return;
  }
  if (NETWORK_FIRST.test(url.pathname)) {
    event.respondWith(networkFirst(req));
    return;
  }
  // Anything else goes to the network untouched.
});
