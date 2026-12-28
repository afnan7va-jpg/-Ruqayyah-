/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>;
};

const NOTIFICATION_TITLE = 'الرقية الشرعية';
const NOTIFICATION_BODY = 'حان وقت رقيتك، توكل على الله وابدأ.';

const STATIC_ASSETS_CACHE = 'ruqyah-static-assets';
const HERO_ARTWORKS = [
  '/assets/aistudio/__________________________Ndzi_f2076740.png',
  '/assets/aistudio/_______________________________ab0e78de.png',
];

// Preserve auto-update & silent offline precaching with WebKit-safe install lifecycle
self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(STATIC_ASSETS_CACHE);
        await Promise.allSettled(
          HERO_ARTWORKS.map(async (url) => {
            const existing = await cache.match(url);
            if (!existing) {
              await cache.add(url);
            }
          }),
        );
      } catch {
        // Never block activation if artwork warm-caching fails on poor connections
      }
    })(),
  );
});

clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// SPA navigation fallback for offline opening
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//],
  }),
);

// Runtime cache for static images and fonts (matches previous CacheFirst policy)
registerRoute(
  ({ url, request }) =>
    !url.pathname.startsWith('/@') &&
    !url.pathname.startsWith('/node_modules/') &&
    !url.pathname.startsWith('/src/') &&
    (request.destination === 'image' || request.destination === 'font'),
  new CacheFirst({
    cacheName: 'ruqyah-static-assets',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  }),
);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

// Real Web Push delivery handler — works even when the app tab/window is completely closed
self.addEventListener('push', (event: PushEvent) => {
  let slot = 'daily';
  let dateKey = '';
  let targetUrl = '/';

  if (event.data) {
    try {
      const parsed = event.data.json() as {
        slot?: string;
        dateKey?: string;
        url?: string;
      };
      if (typeof parsed.slot === 'string' && parsed.slot) slot = parsed.slot;
      if (typeof parsed.dateKey === 'string') dateKey = parsed.dateKey;
      if (typeof parsed.url === 'string' && parsed.url.startsWith('/')) {
        targetUrl = parsed.url;
      }
    } catch {
      // Always fall back to the fixed Arabic Ruqyah reminder text
    }
  }

  const tag =
    slot === 'test'
      ? `ruqyah-test-${Date.now()}`
      : dateKey
        ? `ruqyah-${slot}-${dateKey}`
        : `ruqyah-${slot}`;

  const showPromise = self.registration.showNotification(NOTIFICATION_TITLE, {
    body: NOTIFICATION_BODY,
    icon: '/pwa-192x192.png',
    badge: '/favicon-32x32.png',
    dir: 'rtl',
    lang: 'ar',
    tag,
    data: { url: targetUrl, slot },
  });

  event.waitUntil(showPromise);
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const rawUrl =
    event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';
  const targetUrl = rawUrl.startsWith('/') ? rawUrl : '/';

  const openPromise = self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          void client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    });

  event.waitUntil(openPromise);
});
