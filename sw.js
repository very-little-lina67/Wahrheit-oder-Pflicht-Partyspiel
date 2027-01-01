/* Service Worker – macht die App in Chrome installierbar (PWA) */
const CACHE_NAME = "wop-party-v138";
const PRECACHE = [
  "./",
  "./index.html",
  "./changelog.html",
  "./regelwerk.html",
  "./impressum.html",
  "./datenschutz.html",
  "./durchschnitt.html",
  "./css/style.css",
  "./js/app.js",
  "./js/content-filter.js",
  "./js/cookie-consent.js",
  "./js/wop-socket-client.js",
  "./js/stickers.js",
  "./js/lang-ja.js",
  "./js/sileo-bundle.js",
  "./js/sileo-bundle.css",
  "./docs/CHANGELOG.md",
  "./docs/CHANGELOG.en.md",
  "./docs/CHANGELOG.nl.md",
  "./docs/CHANGELOG.ja.md",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./apple-touch-icon-180.png",
  "./favicon-32.png",
  "./favicon-48.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE.map((url) =>
          fetch(url, { cache: "no-cache" })
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first für HTML/JS (Spiel bleibt aktuell), Cache-Fallback offline
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // WebSockets & REST APIs niemals cachen
  if (url.pathname.startsWith("/socket.io/") ||
      url.pathname.startsWith("/api/") ||
      url.hostname.includes("googleapis.com") ||
      url.hostname.includes("gstatic.com")) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => {
            try { cache.put(req, copy); } catch (e) {}
          });
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        if (req.mode === "navigate") return caches.match("./index.html");
        return Response.error();
      }))
  );
});


/* System-Benachrichtigungen (Hintergrund / geschlossene App / installierte PWA) */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || "./";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && "focus" in client) {
          client.postMessage({ type: "NOTIFICATION_CLICK", data: data });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});

let lastClientVisible = false;
let lastClientVisibleAt = 0;
const recentShownTags = new Map();

function markTagShown(tag) {
  if (!tag) return;
  const now = Date.now();
  recentShownTags.set(tag, now);
  if (recentShownTags.size > 40) {
    for (const [k, ts] of recentShownTags.entries()) {
      if ((now - ts) > 30000) recentShownTags.delete(k);
    }
  }
}

try {
  const visChannel = new BroadcastChannel("wop_visibility_channel");
  visChannel.onmessage = (event) => {
    const msg = event.data || {};
    if (msg.type === "CLIENT_VISIBILITY") {
      lastClientVisible = Boolean(msg.visible);
      lastClientVisibleAt = msg.visible ? (msg.timestamp || Date.now()) : 0;
    }
  };
} catch (e) {}

self.addEventListener("message", (event) => {
  const msg = event.data || {};
  if (msg.type === "CLIENT_VISIBILITY") {
    lastClientVisible = Boolean(msg.visible);
    lastClientVisibleAt = msg.visible ? (msg.timestamp || Date.now()) : 0;
    return;
  }
  if (msg.type === "SHOW_NOTIFICATION") {
    const tag = msg.tag || "wop-notify";
    markTagShown(tag);
    event.waitUntil(
      self.registration.showNotification(msg.title || "Wahrheit oder Pflicht", {
        body: msg.body || "",
        icon: msg.icon || "./icon-192.png",
        badge: msg.badge || "./favicon-48.png",
        tag: tag,
        renotify: true,
        requireInteraction: false,
        data: msg.data || {}
      })
    );
  }
});

// Push-Events: auch bei geschlossener / minimierter / im Hintergrund laufender App
self.addEventListener("push", (event) => {
  let payload = { title: "Wahrheit oder Pflicht", body: "", data: {} };
  try {
    if (event.data) {
      const json = event.data.json();
      if (json) {
        payload.title = json.title || payload.title;
        payload.body = json.body || json.message || "";
        payload.data = json.data || {};
        if (json.icon) payload.icon = json.icon;
        if (json.tag) payload.tag = json.tag;
      } else {
        payload.body = event.data.text() || "";
      }
    }
  } catch (e) {
    try { payload.body = event.data ? event.data.text() : ""; } catch (e2) {}
  }
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      const hasOpenClients = Boolean(clientList && clientList.length > 0);
      const hasFocusedVisibleClient = hasOpenClients && clientList.some(
        (client) => client.visibilityState === "visible" && client.focused === true
      );
      const hasVisibleClientWithRecentFocus = hasOpenClients
        && clientList.some((client) => client.visibilityState === "visible")
        && lastClientVisible
        && (Date.now() - lastClientVisibleAt) < 12000;
      const isAppVisible = Boolean(hasFocusedVisibleClient || hasVisibleClientWithRecentFocus);

      if (isAppVisible) {
        // App ist aktiv im Vordergrund geöffnet: Nur In-App-Benachrichtigung, KEINE System-Benachrichtigung!
        console.log("[SW] Push-Event empfangen, aber App ist im Vordergrund aktiv. System-Benachrichtigung wird unterdrückt.");
        return;
      }

      const tag = payload.tag || "wop-push";
      const shownAt = recentShownTags.get(tag) || 0;
      const recentlyShownByClient = (Date.now() - shownAt) < 8000;

      return self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: payload.icon || "./icon-192.png",
        badge: "./favicon-48.png",
        tag: tag,
        renotify: !recentlyShownByClient,
        silent: recentlyShownByClient,
        data: Object.assign({ url: "./" }, payload.data || {})
      });
    })
  );
});
