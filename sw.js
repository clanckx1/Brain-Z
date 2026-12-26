// Offline support: always try the network first, use the saved copy when offline
const C='brainz-v17';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','bank.js','manifest.webmanifest','icon-192.png','features.js','attach.js','cloud.js',
 ...['app','auth','app-check','ai','firestore'].map(n=>`https://www.gstatic.com/firebasejs/13.5.1/firebase-${n}.js`)])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||u.href.startsWith('https://www.gstatic.com/firebasejs/')))return;
  e.respondWith((u.origin===location.origin?fetch(u.href,{cache:'no-cache'}):fetch(e.request)).then(r=>{if(r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
