// Império da Bola — Service Worker Offline (build 55a10feaf8)
const CACHE_NAME = "imperio-da-bola-55a10feaf8";
const FONT_CACHE = 'imperio-da-bola-fonts-v1';
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./assets/index-BXAuPCVi.css",
  "./assets/index-BhxPgKKq.js",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg",
  "./manifest.webmanifest"
];

async function stripRedirect(res) {
  if (!res || !res.redirected) return res;
  const body = await res.blob();
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const url of PRECACHE_URLS) {
        try {
          const req = new Request(url, { cache: 'reload' });
          const res = await fetch(req);
          if (res && res.ok) {
            await cache.put(url, await stripRedirect(res));
          }
        } catch (_err) {
          // Ignora falha pontual sem travar o restante do precache
        }
      }
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('imperio-da-bola-') && k !== CACHE_NAME && k !== FONT_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function fetchWithTimeout(request, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache suave para Google Fonts (cai para fonte do sistema quando offline)
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      (async () => {
        const fontCache = await caches.open(FONT_CACHE);
        const cached = await fontCache.match(request);
        if (cached) return cached;
        try {
          const res = await fetchWithTimeout(request, 2500);
          if (res && (res.ok || res.type === 'opaque')) {
            fontCache.put(request, res.clone());
          }
          return res;
        } catch (_err) {
          return new Response('', { status: 200 });
        }
      })()
    );
    return;
  }

  // Apenas recursos da própria origem (GitHub Pages / localhost)
  if (url.origin !== self.location.origin) return;

  // Navegação de página (abrir o app offline/modo avião no iPhone/Android)
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const networkRes = await fetchWithTimeout(request, 3000);
          if (networkRes && networkRes.ok) {
            const clean = await stripRedirect(networkRes.clone());
            cache.put('./index.html', clean);
            return networkRes;
          }
        } catch (_err) {
          // Offline ou conexão instável -> serve direto do cache!
        }
        return (
          (await cache.match('./index.html')) ||
          (await cache.match('./')) ||
          (await caches.match(request, { ignoreSearch: true })) ||
          new Response('Modo offline ativo. Reabra o app.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        );
      })()
    );
    return;
  }

  // Assets estáticos (JS, CSS, PNG, SVG, manifest): Cache-First instantâneo!
  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const networkRes = await fetch(request);
        if (networkRes && networkRes.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, networkRes.clone());
        }
        return networkRes;
      } catch (_err) {
        return new Response('', { status: 504 });
      }
    })()
  );
});
