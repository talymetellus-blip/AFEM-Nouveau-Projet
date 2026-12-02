
const CACHE_NAME = 'afem-shell-v3';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

const SUPABASE_LIBRARY =
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/dist/umd/supabase.min.js';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const file of APP_SHELL) {
      try {
        const response = await fetch(file);
        if (response.ok) {
          await cache.put(file, response);
        }
      } catch (error) {
        // Kontinye menm si yon fichye pa disponib.
      }
    }

    try {
      const response = await fetch(SUPABASE_LIBRARY);
      if (response.ok) {
        await cache.put(SUPABASE_LIBRARY, response);
      }
    } catch (error) {
      // Bibliyotèk la ap disponib nan cache si li te deja telechaje.
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key.startsWith('afem-shell-') && key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isAppFile = url.origin === self.location.origin;
  const isSupabaseLibrary = request.url === SUPABASE_LIBRARY;

  if (!isAppFile && !isSupabaseLibrary) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      const response = await fetch(request);

      if (response && response.ok) {
        await cache.put(request, response.clone());
      }

      return response;
    } catch (error) {
      const cached = await cache.match(request);

      if (cached) return cached;

      if (request.mode === 'navigate') {
        return (
          await cache.match('./index.html') ||
          Response.error()
        );
      }

      return Response.error();
    }
  })());
});
 
