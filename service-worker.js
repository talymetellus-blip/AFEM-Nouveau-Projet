 
 const CACHE_NAME = 'afem-shell-v5';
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
      // Bibliyotèk la ka rete nan cache.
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

// Resevwa notifikasyon Web Push
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let data = {};

    try {
      data = event.data ? event.data.json() : {};
    } catch (error) {
      data = {
        body: event.data ? event.data.text() : 'Ou gen yon nouvo mesaj.'
      };
    }

    const title = data.title || 'AFEM — Nouvo mesaj';

    const options = {
      body: data.body || 'Ou resevwa yon nouvo mesaj.',
      icon: './icon-192.png',
      badge: './icon-192.png',
      data: {
        url: data.url || './'
      },
      vibrate: [200, 100, 200],
      tag: data.tag || 'afem-message',
      renotify: true
    };

    await self.registration.showNotification(title, options);
  })());
});

// Lè moun nan peze notifikasyon an
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil((async () => {
    const target = new URL(
      event.notification.data?.url || './',
      self.location.origin
    );

    if (target.origin !== self.location.origin) {
      return;
    }

    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();

        if ('navigate' in client) {
          await client.navigate(target.href);
        }

        return;
      }
    }

    if (self.clients.openWindow) {
      await self.clients.openWindow(target.href);
    }
  })());
});

// Sistèm offline AFEM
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
