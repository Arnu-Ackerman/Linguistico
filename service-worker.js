// Linguistico v2 offline shell. Network-first keeps deployed updates fresh.
const CACHE='linguistico-shell-v6';
const FILES=['./','./index.html','./learning-hub.html','./legacy-home.html','./v2.css','./v2.js','./app-shell.js','./mobile-shell.css','./mobile-polish.css','./depth-effects.css','./SUCCESS_GRAPH_STYLES.css','./learning-hub.js','./course-builder.js','./course-material.js','./styles.css','./portal.html','./portal.css','./portal.js','./portal-config.js','./monitoring.html','./monitoring.css','./monitoring.js','./app.js','./studio.js','./icon.svg','./icon.svg?v=orbital-l','./brand.css','./brand.css?v=1','./assets/brand/icon-192.png','./assets/brand/icon-512.png','./assets/brand/icon-1024.png','./assets/brand/icon-maskable-512.png','./assets/brand/apple-touch-icon.png','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith(fetch(event.request).then(response=>{
  if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{}))}
  return response;
 }).catch(async()=>{
  const cached=await caches.match(event.request);
  if(cached)return cached;
  if(event.request.mode==='navigate')return caches.match('./index.html');
  return Response.error();
 }));
});