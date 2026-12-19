// Cache only the public mobile shell and sample photos. Leave APIs and other pages alone.
const version = "smart-realty-mobile-1219p";
const shell = [
  "/m/", "/m/app.js?v=1219p", "/m/styles.css?v=1219p", "/m/install.js?v=1219p",
  "/m/manifest.webmanifest", "/m/house-192.png", "/m/house-512.png",
  "/apps/smart-realty.svg", "/js/listings.js", "/domain-config.js", "/js/auth-client.js",
  "/supabase-config.js?v=supabase1", "/js/auth-guard.js?v=supabase1"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("smart-realty-mobile-") && name !== version) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const home = req.mode === "navigate" && ["/m/", "/m/index.html"].includes(url.pathname);
  const photo = /^\/images\/(mansion|listing)-\d+\.jpg$/.test(url.pathname) && !url.search;
  const key = home ? "/m/" : url.pathname + url.search;
  if (!photo && !shell.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const cached = await cache.match(key);
    if (photo && cached) return cached;
    try {
      const response = await fetch(req);
      if (response.ok && !response.redirected) {
        await cache.put(key, response.clone()).catch(() => {});
      }
      return response.ok || !cached ? response : cached;
    } catch (error) {
      if (cached) return cached;
      if (photo) return cache.match("/apps/smart-realty.svg");
      throw error;
    }
  })());
});
