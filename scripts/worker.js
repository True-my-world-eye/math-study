/* Injected by scripts/offline.mjs. Only this site's built assets enter the base cache. */
const CORE='study-math-core-__REV__'
const ASSETS=/* FILES */[]
const MANAGED='study-math-library-v1-'
const READY='/__math_ready__'
const PRECACHE=new Set(ASSETS)
const CORE_READY='/__math_core_ready__'
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CORE)
    try{
      await cache.addAll(ASSETS.map(p=>new Request(p,{cache:'reload'})))
      await cache.put(CORE_READY,new Response(JSON.stringify(ASSETS),{headers:{'Content-Type':'application/json'}}))
    }catch(e){await caches.delete(CORE);throw e}
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(k=>k.startsWith('study-math-core-')&&k!==CORE).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})
self.addEventListener('message',e=>{
  if(e.data==='MATH_VERIFY')e.waitUntil((async()=>{
    const cache=await caches.open(CORE)
    const have=new Set((await cache.keys()).map(r=>new URL(r.url).pathname))
    const complete=have.has(CORE_READY)&&ASSETS.every(p=>have.has(p))
    e.ports[0]?.postMessage({complete,count:ASSETS.length})
  })())
  if(e.data==='MATH_UPDATE')e.waitUntil(self.skipWaiting())
})
async function personal(url){
  try{
    const res=await fetch(url,{cache:'no-cache'})
    if(res.ok||res.status===403)return res
  }catch{/* The loopback service may be stopped. */}
  const names=(await caches.keys()).filter(k=>k.startsWith(MANAGED)).reverse()
  const specific=/^\/local\/papers\/([123])(?:\.|\/)/.exec(url.pathname)||/^\/local\/books\/(wu27|drill|wu26|select|z[clp]|f[lp]|z[123][qa])\//.exec(url.pathname)
  const id=specific&&specific[1]
  for(const k of names){
    if(id&&!k.startsWith(MANAGED+id+'-'))continue
    const c=await caches.open(k)
    const match=await c.match(url.pathname)
    if(match&&await c.match(READY))return match
  }
  return new Response('Local file unavailable',{status:404,headers:{'Cache-Control':'no-store'}})
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.get('X-Study-Direct'))return
  if(url.pathname.startsWith('/local/')){
    event.respondWith(personal(url))
    return
  }
  const path=url.pathname==='/'?'/index.html':url.pathname
  // Old workers do not intercept this URL. It keeps the original origin
  // (notes and drafts) but lets the launcher open the latest local build.
  if(request.mode==='navigate'&&path==='/start.html'){
    event.respondWith((async()=>{
      let response
      try{
        response=await fetch(request,{cache:'no-cache'})
        if(response.ok||response.status===403)return response
      }catch{/* A stopped service can still open the installed build. */}
      return await (await caches.open(CORE)).match('/index.html')||response||Response.error()
    })())
    return
  }
  if(!PRECACHE.has(path))return
  event.respondWith((async()=>{
    const cache=await caches.open(CORE)
    return await cache.match(path)||await fetch(request)
  })())
})
