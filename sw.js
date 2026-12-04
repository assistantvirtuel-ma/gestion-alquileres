/* Gestión de Alquileres – service worker: guarda la app en la tableta para abrirla SIN internet.
   Solo toca archivos de este mismo sitio. El tipo de cambio (open.er-api.com, jsDelivr) NUNCA se intercepta ni se guarda. */
const VERSION = '2ff37ae512';
const CACHE = 'alquileres-' + VERSION;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('alquileres-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function timeout(ms){ return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.origin !== self.location.origin) return;   // APIs externas: pasan directo, sin caché
  if(req.mode === 'navigate'){
    // con internet: versión nueva (se guarda para la próxima vez); sin internet o muy lento: la guardada
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try{
        const r = await Promise.race([fetch('./index.html', {cache: 'no-cache'}), timeout(4000)]);
        if(r && r.ok){ c.put('./index.html', r.clone()); return r; }
      }catch(err){}
      return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req).then(r => { if(r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if(hit){ e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
