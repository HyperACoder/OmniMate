// OmniMate offline shell. The app has no server and no accounts, so everything
// it needs is these files: cache the shell on install, serve the shell when the
// network is gone, and cache the hashed build assets as they are first used.
const CACHE_NAME = "omnim8-shell-v2";
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icons/omnim8.svg", "/icons/omnim8-192.png", "/icons/omnim8-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("omnim8-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Only same-origin GETs. The AI provider call is cross-origin and must never
  // be cached or replayed from here.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Never cache API or storage paths even if a deployment still has them.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/manus-storage/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", response.clone()));
          return response;
        })
        .catch(async () => (await caches.match("/index.html")) || (await caches.match("/")) || Response.error())
    );
    return;
  }

  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
        return response;
      }).catch(() => cached))
    );
  }
});
