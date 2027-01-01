// Linguistico v2 offline shell. Network-first keeps deployed updates fresh.
const CACHE='linguistico-shell-v7';
const FILES=['./','./index.html','./learning-hub.html','./legacy-home.html','./v2.css?v=2','./v2.js?v=2','./assets/level-ride.webp','./app-shell.js?v=4','./mobile-shell.css?v=3','./mobile-polish.css','./mobile-polish.css?v=3','./depth-effects.css?v=1','./SUCCESS_GRAPH_STYLES.css?v=3','./SUCCESS_GRAPH_SCRIPT.js?v=3','./learning-hub.js','./course-builder.js?v=2','./course-material.js?v=1','./styles.css','./portal.html','./portal.css','./portal.js','./portal-config.js','./monitoring.html','./monitoring.css','./monitoring.js','./app.js','./studio.js','./icon.svg','./icon.svg?v=orbital-l','./brand.css','./brand.css?v=1','./assets/brand/icon-192.png?v=orbital-l','./assets/brand/icon-512.png?v=orbital-l','./assets/brand/icon-1024.png?v=orbital-l','./assets/brand/icon-maskable-512.png?v=orbital-l','./assets/brand/apple-touch-icon.png?v=orbital-l','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('linguistico-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith(fetch(event.request).then(response=>{
  if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{}))}
  return response;
 }).catch(async()=>{
  const cached=await caches.match(event.request);
  if(cached)return cached;
  if(event.request.mode==='navigate')return await caches.match(event.request,{ignoreSearch:true})||caches.match('./index.html');
  return Response.error();
 }));
});