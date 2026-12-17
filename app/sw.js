// Repaso: guarda la app en el dispositivo para que abra sin conexión.
// El contenido de la clase no pasa por aquí: vive en IndexedDB (js/core.js).
// VERSION y SHELL los rellena scripts/stamp-sw.mjs; al cambiar cualquier archivo cambia VERSION.
const VERSION = "41570c0dc2";
const SHELL = ["./","config.js","css/app.css","css/fonts.css","css/repaso.css","fonts/sora-latin-600-normal.woff2","fonts/sora-latin-700-normal.woff2","fonts/source-sans-3-latin-400-normal.woff2","fonts/source-sans-3-latin-600-normal.woff2","fonts/source-sans-3-latin-700-normal.woff2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/maskable-512.png","icons/maskable.svg","js/boot.js","js/core.js","js/repaso.js","js/ui.js","manifest.webmanifest","uic-logo-blue.svg","uic-logo.svg","vendor/jsQR.js","vendor/qrcode.js","vendor/supabase.js"];
const CACHE = "repaso-" + VERSION;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("repaso-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;   // Supabase, tiempo: red directa
  if (req.mode === "navigate") {
    // la página siempre desde la caché (abre al instante y sin conexión); index.html es la única página
    e.respondWith(caches.match("./", { ignoreSearch: true }).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
