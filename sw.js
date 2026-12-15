// Guarda la aplicación para abrirla sin conexión.
// Con internet siempre busca primero la versión publicada, así un despliegue nuevo se ve al recargar.
const CACHE = 'vetcalc-hospital-3';
const ARCHIVOS = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/fondo.js', 'js/iconos.js', 'js/calculos.js', 'js/util.js', 'js/db.js', 'js/datos.js', 'js/negocio.js', 'js/vistas.js', 'js/app.js',
  'fonts/inter-500.woff', 'fonts/inter-600.woff', 'fonts/inter-700.woff', 'fonts/source-sans-400.woff', 'fonts/source-sans-600.woff',
  'img/perro.webp', 'img/gato.webp', 'img/vaca.webp', 'img/cerdo.webp', 'img/conejo.webp', 'img/canario.webp', 'img/icon-192.png', 'img/icon-512.png',
  'img/fondo/alpaca.webp', 'img/fondo/caballo.webp', 'img/fondo/cabritos.webp', 'img/fondo/canario.webp', 'img/fondo/cerdo.webp', 'img/fondo/conejo.webp', 'img/fondo/cordero.webp', 'img/fondo/cuy.webp', 'img/fondo/gallina.webp', 'img/fondo/gatito.webp', 'img/fondo/gato-naranja.webp', 'img/fondo/gato-negro.webp', 'img/fondo/gato-pelota.webp', 'img/fondo/gato-sentado.webp', 'img/fondo/gato.webp', 'img/fondo/guacamayo.webp', 'img/fondo/hamster.webp', 'img/fondo/mono.webp', 'img/fondo/patito.webp', 'img/fondo/pato.webp', 'img/fondo/perro.webp', 'img/fondo/perro2.webp', 'img/fondo/tortuga.webp', 'img/fondo/vaca.webp'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
