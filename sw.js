const CACHE_NAME = "kalorie-cache-v2";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Nie cache'ujemy zapytań do zewnętrznych API (wyszukiwanie produktów, kody kreskowe)
  if (url.origin !== self.location.origin) return;

  // HTML/JSON: najpierw sieć (żeby aktualizacje wchodziły od razu), cache tylko jako zapasowa opcja offline
  if (e.request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith(".json")) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // Reszta (ikony itp.): cache-first
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
