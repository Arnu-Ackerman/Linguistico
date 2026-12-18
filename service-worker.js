// Linguistico v2 offline shell. Network-first keeps deployed updates fresh.
const CACHE='linguistico-shell-v3';
const FILES=['./','./index.html','./learning-hub.html','./legacy-home.html','./v2.css','./v2.js','./app-shell.js','./mobile-shell.css','./learning-hub.js','./styles.css','./app.js','./studio.js','./icon.svg','./manifest.webmanifest'];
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