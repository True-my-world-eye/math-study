/* Generated for an ordinary static directory. Navigation always checks
   the hosting platform when online. Static files belong only to this scope. */
const ROOT=self.registration.scope
const PREFIX='math-room:web:'+new URL(ROOT).pathname+':'
const CORE=PREFIX+'__REV__'
const FILES=/* FILES */{}
const HOME_INDEX=__HOME_INDEX__
const url=name=>new URL(name,ROOT).href
const resources=new Set(Object.keys(FILES).map(url))
const entries=new Set(['','index.html','start','start.html'].map(url))
const index=url('index.html')
const sentinel=url('__math_web_ready__')
async function checkHome(){
  // Sites redirects index.html to the directory, and can append platform
  // code before </body>. Validate the original application, cache the full
  // authorized response. A login page can also be a 200 text/html response.
  const r=await fetch(ROOT,{credentials:'same-origin',cache:'reload',redirect:'error'})
  if(!r.ok||!/^text\/html/i.test(r.headers.get('Content-Type')||''))throw Error('站点入口不可用')
  const text=await r.clone().text()
  const end=text.lastIndexOf('</body>')
  if(end<HOME_INDEX)throw Error('站点入口不完整')
  const bytes=new TextEncoder().encode(text.slice(0,HOME_INDEX)+text.slice(end))
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if('sha256-'+btoa(String.fromCharCode(...hash))!==FILES['index.html'])throw Error('站点版本变化，请刷新')
  return r
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CORE)
  try{
    const home=await checkHome()
    const assets=Object.entries(FILES).filter(([file])=>file!=='index.html')
    // Bounded parallel fetches avoid starving the current tab on a slow host.
    for(let i=0;i<assets.length;i+=10){
      await cache.addAll(assets.slice(i,i+10).map(([name,integrity])=>
        new Request(url(name),{cache:'reload',credentials:'same-origin',redirect:'error',integrity})))
    }
    await cache.put(index,home)
    await cache.put(sentinel,new Response('ready'))
  }catch(error){await caches.delete(CORE);throw error}
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const stale=(await caches.keys()).filter(key=>key!==CORE&&(key.startsWith(PREFIX)||
    (new URL(ROOT).pathname==='/'&&/^study-math-core-[0-9a-f]{16}$/.test(key))))
  await Promise.all(stale.map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('message',e=>{
  if(e.data==='MATH_UPDATE')e.waitUntil(self.skipWaiting())
  if(e.data==='MATH_VERIFY')e.waitUntil((async()=>{
    const have=new Set((await (await caches.open(CORE)).keys()).map(r=>r.url))
    const complete=have.has(sentinel)&&Array.from(resources).every(p=>have.has(p))
    e.ports[0]?.postMessage({complete,count:resources.size})
  })())
})
async function enter(request){
  try{
    // Never fall back on a 401, 403, redirect, or an HTTP error page.
    return await fetch(request,{cache:'no-cache'})
  }catch(error){
    const cached=await (await caches.open(CORE)).match(index,{ignoreVary:true})
    if(cached)return cached
    throw error
  }
}
self.addEventListener('fetch',e=>{
  const req=e.request
  if(req.method!=='GET'||!req.url.startsWith(ROOT))return
  if(req.mode==='navigate'){
    const target=new URL(req.url)
    target.search='';target.hash=''
    if(entries.has(target.href))e.respondWith(enter(req))
    return
  }
  if(resources.has(req.url)&&req.url!==index)e.respondWith((async()=>{
    const cache=await caches.open(CORE)
    return await cache.match(req.url,{ignoreVary:true})||await fetch(req)
  })())
})
