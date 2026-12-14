const base = self.registration.scope;
const cacheName = "atowin-shell-v2-" + base;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll([
          base,
          ...[
            "manifest.webmanifest",
            "icons/icon-192.png",
            "icons/icon-512.png",
          ].map((p) => new URL(p, base).href),
        ]),
      ),
  );
  self.skipWaiting();
});
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (
    request.method !== "GET" ||
    request.mode !== "navigate" ||
    !request.url.startsWith(base) ||
    request.url.startsWith(base + "reports/")
  )
    return;
  event.respondWith(
    fetch(request).catch(async () =>
      (await caches.open(cacheName)).match(base),
    ),
  );
});
