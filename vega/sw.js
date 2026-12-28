// Network first, so updates show at once; the saved copy is only for opening offline
const C='vega-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('fetch',e=>{
  // Google's Firebase code never changes for a given version, so keep a copy and use it first
  if(e.request.method==='GET'&&e.request.url.startsWith('https://www.gstatic.com/firebasejs/')){
    e.respondWith(caches.open('vega-google').then(async c=>{
      const kept=await c.match(e.request.url);if(kept)return kept;
      const r=await fetch(e.request);if(r.ok)await c.put(e.request.url,r.clone());return r;
    }));return;
  }
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
