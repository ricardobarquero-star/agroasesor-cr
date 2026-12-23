const CACHE_PREFIX = 'agroasesor-shell-';
const CACHE_NAME = CACHE_PREFIX + 'pdf-estilos-1c2e5722359c';
const ASSETS = ["assets/html2canvas-Dnb5M5TQ.js","assets/index-nutricion-movil-20261218.css","assets/index-pdf-estilos-1c2e5722359c.js","assets/index.es-BsNIrjZB.js","assets/purify.es-7fJ1DZ6H.js"];
const inicio = new URL('index.html', self.registration.scope);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const assets = ASSETS;

    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(
      ['index.html', 'manifest.json', 'favicon.svg', 'icon-192.png', 'icon-512.png', ...assets]
        .map(path => new Request(new URL(path, inicio), { cache: 'reload' }))
    );
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres
      .filter(nombre => nombre.startsWith(CACHE_PREFIX) && nombre !== CACHE_NAME)
      .map(nombre => caches.delete(nombre)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (event.request.mode === 'navigate') {
      try {
        const response = await fetch(event.request);
        return response;
      } catch {
        return await cache.match(inicio) || Response.error();
      }
    }
    const guardado = await cache.match(event.request);
    if (guardado) return guardado;
    const response = await fetch(event.request);
    if (response.ok && url.pathname.includes('/assets/')) {
      const copia = response.clone();
      try { await cache.put(event.request, copia); } catch { /* El recurso se puede servir en línea. */ }
    }
    return response;
  })());
});
