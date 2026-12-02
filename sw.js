const CACHE='matchstudio-v1';
const ASSETS=['./','./index.html','./style.css','./manifest.json','./icon192.png','./icon.png',
'./edu.js','./core.js','./views_matches.js','./views_analysis.js','./views_analysis2.js','./views_reports.js','./views_final.js','./boot.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{
    try{const u=new URL(e.request.url); if(u.origin===location.origin){const cp=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}}catch(_){}
    return resp;
  }).catch(()=>caches.match('./index.html'))));
});
