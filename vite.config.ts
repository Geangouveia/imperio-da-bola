import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function collectFilesRecursive(dir: string, baseDir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === '.nojekyll' || entry.name === 'sw.js') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(fullPath, baseDir));
    } else {
      const rel = path.relative(baseDir, fullPath).split(path.sep).join('/');
      results.push(`./${rel}`);
    }
  }
  return results.sort();
}

function offlinePwaPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'imperio-offline-pwa',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!fs.existsSync(outDir)) return;
      const files = collectFilesRecursive(outDir, outDir);
      const hash = crypto.createHash('sha256');
      for (const rel of files) {
        const abs = path.join(outDir, rel.slice(2));
        hash.update(rel);
        hash.update(fs.readFileSync(abs));
      }
      const buildId = hash.digest('hex').slice(0, 10);
      const cacheName = `imperio-da-bola-${buildId}`;
      const precacheList = Array.from(new Set(['./', './index.html', ...files]));

      const swSource = `// Império da Bola — Service Worker Offline (build ${buildId})
const CACHE_NAME = ${JSON.stringify(cacheName)};
const FONT_CACHE = 'imperio-da-bola-fonts-v1';
const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};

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
`;

      fs.writeFileSync(path.join(outDir, 'sw.js'), swSource, 'utf8');
      console.log(`[offline-pwa] Generated sw.js (${cacheName}) with ${precacheList.length} cached files.`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), offlinePwaPlugin()],
  server: {
    host: true,
    port: 5173,
  },
});
