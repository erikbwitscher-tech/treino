// Ao mudar qualquer arquivo, aumente a versão para os celulares atualizarem.
const V='treino-v1';
const A=['./','index.html','dados.js','figuras.js','app.js','manifest.webmanifest','icones/180.png','icones/192.png','icones/512.png',...[400,500,600,700].map(w=>`fontes/barlow-latin-${w}-normal.woff2`),'fontes/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('treino-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>(await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true}))||fetch(e.request)))});
