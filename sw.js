const CACHE='aaisaheb-medical-v12-54';
const CACHE_PREFIX='aaisaheb-medical-';
const FILES=['./','./index.html','./app.js?v=0.12.45','./firebase-auth.js','./manifest.webmanifest','./assets/aaisaheb-medical-logo.svg'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES);await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const names=await caches.keys();await Promise.all(names.filter(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 const freshFirst=request.mode==='navigate'||/\.(?:html|js|css|webmanifest)$/.test(url.pathname);
 if(freshFirst){
  event.respondWith((async()=>{try{const response=await fetch(request,{cache:'no-store'});if(response&&response.ok){const cache=await caches.open(CACHE);cache.put(request,response.clone());}return response;}catch(error){return (await caches.match(request))||(await caches.match('./index.html'));}})());
 }else{
  event.respondWith((async()=>{const cached=await caches.match(request);if(cached)return cached;try{const response=await fetch(request);if(response&&response.ok){const cache=await caches.open(CACHE);cache.put(request,response.clone());}return response;}catch(error){return caches.match('./index.html');}})());
 }
});