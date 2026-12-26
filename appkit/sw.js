/* Spotter's offline worker. build_app.py fills in the version and a print (hash) of every file.
   The app opens from this phone, never from the web, so it opens just as fast with no signal. Each time it does, the browser looks at
   this file again; when it has changed, the new version is fetched in the background, checked file by file, and is what opens next.
   Until every file has arrived and matches, the version that's here stays. */
const V='/*VERSION*/', FILES={/*FILES*/};
const print=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
// one file, exactly as this version was built: what the browser already has if it's that, or fresh from the web
async function get(c,f){ for(const [url,cache] of [[f,'default'],[f+'?v='+FILES[f],'reload']]){ const r=await fetch(url,{cache}); if(!r.ok) continue; const b=await r.arrayBuffer();
    if(await print(b)===FILES[f]) return c.put(f,new Response(b,{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream'}})); }
  throw new Error('Spotter: '+f+' is not the one this version was made with'); }
self.addEventListener('install',e=>{ e.waitUntil(caches.open(V).then(c=>Promise.all(Object.keys(FILES).map(f=>get(c,f)))).then(()=>self.skipWaiting(),x=>caches.delete(V).then(()=>{ throw x; }))); });
self.addEventListener('activate',e=>{ e.waitUntil(self.clients.claim()); });
// the last version's files go the first time this one opens the app, not before: a page that was open during the change may still need one
const tidy=()=>caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k))));
const HOME=new URL('./',location).pathname;
self.addEventListener('fetch',e=>{ const r=e.request, u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin) return;
  if(r.mode==='navigate'&&(u.pathname===HOME||u.pathname===HOME+'index.html')){ e.respondWith(caches.open(V).then(c=>c.match('./')).then(m=>m||fetch(r))); e.waitUntil(tidy()); return; }
  e.respondWith(caches.match(r).then(m=>m||fetch(r))); });
