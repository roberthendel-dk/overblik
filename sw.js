/*
 * Produktionsplan – service worker
 * Gør værktøjet installerbart og lader det åbne uden net.
 * Egne filer: netværk først (så nye versioner altid slår igennem), ellers den gemte kopi.
 * Excel-biblioteket (fast version på CDN): gemt kopi først.
 * Dropbox og alt andet går uden om, så data aldrig kommer fra en gammel kopi.
 */
const CACHE = 'produktionsplan-v1';
const SKAL = ['./', './index.html', './kerne.js', './manifest.webmanifest', './favicon.svg', './favicon.ico',
  './ikoner/ikon-192.png', './ikoner/ikon-512.png', './ikoner/apple-touch-icon.png'];
const SHEETJS = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SKAL.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.href === SHEETJS) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
      return res;
    })));
    return;
  }
  if (url.origin !== self.location.origin) return; // Dropbox, nav.js-fejl osv. røres ikke

  e.respondWith(fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') {
      const kopi = res.clone();
      caches.open(CACHE).then((c) => c.put(req, kopi));
    }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit ||
    // Uden net: en side med andre parametre (?v=…, ?fra=…) får den gemte forside
    (req.mode === 'navigate' ? caches.match('./index.html').then((i) => i || caches.match('./')) : undefined)
  )));
});
