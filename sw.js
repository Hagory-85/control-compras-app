/* Software control compras: para que la app se abra sin internet (por ejemplo, dentro del súper). */
const VERSION = "jd-compra-4";
const APP = ["./", "index.html", "app.js", "nucleo.js", "estilos.css", "manifest.webmanifest", "pdf.min.js", "pdf.worker.min.js",
  "sql-wasm.js", "sql-wasm.wasm", "icono-180.png", "icono-192.png", "icono-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("jd-compra") && k !== VERSION)
  .map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// primero la red (para tener siempre la última versión) y, sin red, la copia
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))));
});
