const CACHE_PREFIX = "masir-sarvat-preview-v1-pwa";
const CACHE = `${CACHE_PREFIX}:28`;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./game-v1.html", "./src/app.js", "./src/app.css", "./src/game-engine.js", "./src/trade-cycle.js", "./src/financing.js", "./src/economy.js", "./src/rng.js", "./src/save-data.js", "./src/cards.js", "./src/opportunity-library.js", "./src/opportunity-library-ui.js?v=opportunity-dossier-pages-v2"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(`${CACHE_PREFIX}:`) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    // Keep navigations fresh after deployment; use the cached shell only offline.
    if (event.request.mode === "navigate" || url.pathname.endsWith("/index.html")) {
      try {
        const response = await fetch(new Request(event.request, { cache: "no-store" }));
        if (response.ok) {
          await cache.put(event.request, response.clone());
          await cache.put("./index.html", response.clone());
        }
        return response;
      } catch (error) {
        return (await cache.match(event.request)) ||
          (await cache.match("./index.html")) ||
          (await cache.match("./")) ||
          Response.error();
      }
    }

    const cached = await cache.match(event.request);
    if (cached) return cached;

    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch (error) {
      return Response.error();
    }
  })());
});