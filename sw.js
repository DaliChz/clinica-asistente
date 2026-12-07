// Offline support. Network first (so updates arrive as soon as they are published),
// falling back to the cached copy when there is no connection or the network is slow.
// Only same-origin files are handled; requests to OpenAI always go straight to the network.
const CACHE = "clinica-v16";
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "css/tablet.css",
  "css/design.css",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "js/01-core.js",
  "js/02-data-base.js",
  "js/03-app-core.js",
  "js/04-v2-guided.js",
  "js/05-v4-presentation.js",
  "js/06-v5-bibliography.js",
  "js/07-v6-materials.js",
  "js/08-v7-drugs-data.js",
  "js/09-v8-pharmacology.js",
  "js/10-v9-vaccination.js",
  "js/11-v9-interview.js",
  "js/12-v10-contextual.js",
  "js/20-identity.js",
  "js/21-storage.js",
  "js/22-ai-openai.js",
  "js/23-tablet-ui.js",
  "js/24-ai-fuel.js",
  "js/25-print-form.js",
  "js/26-v12-record.js",
  "js/27-ai-assist.js",
  "js/28-design.js",
  "js/29-chat-edit.js",
  "vendor/pdf-lib.min.js",
  "js/30-boot.js",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const network = fetch(req, { cache: "no-cache" }).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      });
      const timeout = new Promise((r) => setTimeout(r, 4000));
      try {
        const res = await Promise.race([network, timeout]);
        if (res) return res;
      } catch {}
      const cached = await cache.match(req, { ignoreSearch: true });
      return cached || network;
    })(),
  );
});
