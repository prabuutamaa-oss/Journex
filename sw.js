const C='journex-v2',V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const FILES=['./','index.html','app.js','config.js','manifest.json','icon-192.png','logo.png',V+'app.js',V+'auth.js',V+'firestore.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!=='GET'||!(u.startsWith(location.origin)||u.startsWith(V)))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request)))});
