import { clientsClaim } from "workbox-core";
import { ExpirationPlugin } from "workbox-expiration";
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from "workbox-strategies";

declare global {
  interface Window {
    __WB_MANIFEST: (PrecacheEntry | string)[];
  }
}

interface SwPushEvent extends ExtendableEvent {
  data?: {
    json: () => {
      title?: string;
      body?: string;
      url?: string;
      icon?: string;
      badge?: string;
      category?: string;
    };
    text: () => string;
  } | null;
}

interface SwNotificationClickEvent extends ExtendableEvent {
  notification: Notification & { data?: { url?: string } };
}

interface SwRegistrationLike {
  showNotification: (title: string, options?: NotificationOptions) => Promise<void>;
}

interface SwClientsLike {
  matchAll: (opts: { type: string; includeUncontrolled?: boolean }) => Promise<
    Array<{ url: string; focus?: () => Promise<unknown>; navigate?: (u: string) => Promise<unknown> }>
  >;
  openWindow: (url: string) => Promise<unknown>;
}

interface SwGlobalLike {
  location: Location;
  registration: SwRegistrationLike;
  clients: SwClientsLike;
  skipWaiting: () => Promise<void>;
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
}

const sw = self as unknown as SwGlobalLike;

sw.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// HTML navigations: NetworkFirst so deployments always serve latest chunk manifest
registerRoute(
  ({ request }) => request.mode === "navigate",
  new NetworkFirst({
    cacheName: "pages-shell",
    networkTimeoutSeconds: 3,
    plugins: [
      new ExpirationPlugin({
        maxEntries: 25,
        maxAgeSeconds: 24 * 60 * 60,
      }),
    ],
  })
);

// Hashed immutable static assets
registerRoute(
  ({ url }) => /\/assets\/.*\.(?:js|css)$/i.test(url.pathname),
  new CacheFirst({
    cacheName: "hashed-assets",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  })
);

// Notice Board & time-sensitive alerts: always prefer network first so new timetables appear immediately
registerRoute(
  ({ url }) => /\/api\/catalog/i.test(url.pathname) && url.searchParams.get("type") === "notices",
  new NetworkFirst({
    cacheName: "edge-notices",
    networkTimeoutSeconds: 3,
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 10 * 60,
      }),
    ],
  })
);

// Vercel Edge public catalog responses
registerRoute(
  ({ url }) => /\/api\/catalog/i.test(url.pathname),
  new StaleWhileRevalidate({
    cacheName: "edge-catalog",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 12 * 60 * 60,
      }),
    ],
  })
);

// Google Fonts
registerRoute(
  ({ url }) => /^https:\/\/fonts\.(?:googleapis|gstatic)\.com$/i.test(url.hostname),
  new CacheFirst({
    cacheName: "google-fonts",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 365 * 24 * 60 * 60,
      }),
    ],
  })
);

// Web Push receiver for backgrounded tabs, PWA, and mobile browser notifications
sw.addEventListener("push", (rawEvent) => {
  const event = rawEvent as SwPushEvent;
  let title = "NOTESCSBS Update";
  let body = "New academic notes or announcements are available.";
  let url = "/";
  let icon = "/logo-sm.png";
  let badge = "/logo-sm.png";

  if (event.data) {
    try {
      const payload = event.data.json();
      title = payload.title || title;
      body = payload.body || body;
      url = payload.url || url;
      icon = payload.icon || icon;
      badge = payload.badge || badge;
    } catch {
      const txt = event.data.text();
      if (txt) body = txt;
    }
  }

  event.waitUntil(
    sw.registration.showNotification(title, {
      body,
      icon,
      badge,
      tag: `notescsbs-${Date.now()}`,
      data: { url },
    } as NotificationOptions)
  );
});

// Notification click handler: focus an open NOTESCSBS window or open the target path
sw.addEventListener("notificationclick", (rawEvent) => {
  const event = rawEvent as SwNotificationClickEvent;
  event.notification.close();

  const rawTarget = event.notification?.data?.url || "/";
  const targetUrl = new URL(rawTarget, sw.location.origin).href;

  event.waitUntil(
    sw.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(sw.location.origin)) {
          if (typeof client.navigate === "function") {
            void client.navigate(targetUrl);
          }
          if (typeof client.focus === "function") {
            return client.focus();
          }
        }
      }
      return sw.clients.openWindow(targetUrl);
    })
  );
});
