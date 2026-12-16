const CACHE='aaisaheb-medical-v12-13';
const CACHE_PREFIX='aaisaheb-medical-';
const FILES=['./','./index.html','./app.js','./firebase-auth.js','./manifest.webmanifest','./assets/aaisaheb-medical-logo.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const names=await caches.keys();await Promise.all(names.filter(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));await self.clients.claim();})()));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>caches.match('./index.html')))));
