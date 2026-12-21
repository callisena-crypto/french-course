/* French course: offline shell, saved episodes, and range requests for iPhone audio */
const SHELL="fc-shell-v2",AUDIO="fc-audio-v1",FONTS="fc-fonts-v1";
const FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","audio/cover.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![SHELL,AUDIO,FONTS].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function audio(req){
  const c=await caches.open(AUDIO);const hit=await c.match(req.url,{ignoreSearch:true});
  if(!hit)return fetch(req);
  const range=req.headers.get("range");if(!range)return hit;
  const buf=await hit.arrayBuffer();const size=buf.byteLength;
  const m=/bytes=(\d*)-(\d*)/.exec(range);let start=m&&m[1]?+m[1]:0,end=m&&m[2]?+m[2]:size-1;
  if(m&&!m[1]&&m[2]){start=size-(+m[2]);end=size-1}
  end=Math.min(end,size-1);
  return new Response(buf.slice(start,end+1),{status:206,headers:{"Content-Type":"audio/mpeg","Content-Range":`bytes ${start}-${end}/${size}`,"Content-Length":String(end-start+1),"Accept-Ranges":"bytes"}});
}
self.addEventListener("fetch",e=>{const req=e.request;if(req.method!=="GET")return;const url=new URL(req.url);
  if(url.origin===location.origin&&url.pathname.endsWith(".mp3")){e.respondWith(audio(req));return}
  if(url.hostname==="fonts.googleapis.com"||url.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open(FONTS).then(c=>c.match(req).then(h=>h||fetch(req).then(r=>{c.put(req,r.clone());return r}))));return}
  if(url.origin===location.origin){
    e.respondWith(caches.open(SHELL).then(c=>c.match(req,{ignoreSearch:true}).then(h=>{
      const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>h);
      return h||net})));
  }
});
