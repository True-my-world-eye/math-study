import {newId} from './edition'
import {website} from './edition'
type Asset=[path:string,bytes:number,digest:string]
export type Bundle={id:string,label:string,bytes:number,version:string,files:Asset[]}
export type SavedBundle={id:string,label:string,bytes:number,version:string,items:number,time:number,cache:string}
export const megabytes=(bytes:number)=>(bytes/1048576).toFixed(1)+' MiB'
const prefix='study-math-library-v1-',marker='/__math_ready__'
import {bookIds} from './volumes'
export const allowedIds=['1','2','3',...bookIds]
const resource=(id:string)=>prefix+id+'-'
const keysFor=async(id:string)=>(await caches.keys()).filter(k=>k.startsWith(resource(id)))
export async function manifests(){
  if(website)return []
  const data=await Promise.all(['papers','books'].map(async kind=>{
    try{
      const r=await fetch('/local/'+kind+'/offline.json')
      if(!r.ok)return []
      const list=await r.json() as Bundle[]
      return list.filter(b=>allowedIds.includes(b.id)&&b.files.length>0&&b.files.every(([url,size,digest])=>new RegExp('^/local/'+kind+'/[a-z0-9/-]+[.](webp|json)$').test(url)&&size>0&&/^[0-9a-f]{64}$/.test(digest)))
    }catch{return []}
  }))
  return data.flat()
}
export async function installed(){
  if(website)return []
  const result:SavedBundle[]=[]
  const names=(await caches.keys()).filter(k=>k.startsWith(prefix)).reverse()
  for(const key of names){
    const c=await caches.open(key)
    const r=await c.match(marker)
    if(!r)continue
    const record=await r.json() as SavedBundle
    if(allowedIds.includes(record.id)&&record.cache===key&&!result.some(v=>v.id===record.id))result.push(record)
  }
  return result
}
async function exclusive<T>(action:()=>Promise<T>){
  if(!navigator.locks)return action()
  return navigator.locks.request('study-math-library-operation',{ifAvailable:true},async lock=>{
    if(!lock)throw Error('另一个标签页正在处理离线资料，请稍后再试。')
    return action()
  })
}
export const forgetBundle=(id:string)=>exclusive(async()=>{
  if(!allowedIds.includes(id))throw Error('无效的资料编号')
  for(const k of await keysFor(id))await caches.delete(k)
})
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
async function verifyCopy(response:Response,size:number,digest:string){
  const buf=await response.arrayBuffer()
  if(buf.byteLength!==size||hex(await crypto.subtle.digest('SHA-256',buf))!==digest)throw Error('文件与本机资料清单不一致，请更新资料后重试。')
  return new Response(buf,{status:200,headers:{
    'Content-Type':response.headers.get('Content-Type')??'application/octet-stream',
    'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
    'Content-Length':String(size),'Cache-Control':'private, no-cache'
  }})
}
export type Saving=(done:number,total:number)=>void
// The marker is the commit point. Failed or cancelled updates never replace an existing usable set.
export const saveBundle=(b:Bundle,progress:Saving,signal:AbortSignal)=>exclusive(async()=>{
  if(!allowedIds.includes(b.id))throw Error('资料编号无效')
  const old=await keysFor(b.id)
  const name=resource(b.id)+newId()
  const cache=await caches.open(name)
  const total=b.files.length
  let next=0,done=0,bad:unknown
  const worker=async()=>{
    while(next<total&&!bad){
      const [path,size,digest]=b.files[next++]
      try{
        signal.throwIfAborted()
        const r=await fetch(path,{cache:'no-store',headers:{'X-Study-Direct':'1'},signal})
        if(!r.ok)throw Error('本机资料有缺失，请先确认本机服务已启动。')
        const checked=await verifyCopy(r,size,digest)
        await cache.put(path,checked)
        done++
        if(done%8===0||done===total)progress(done,total)
      }catch(e){bad=e}
    }
  }
  try{
    await Promise.all(Array.from({length:8},worker))
    if(bad)throw bad
    signal.throwIfAborted()
    const file=b.id.length===1?'papers':'books'
    const manifest='/local/'+file+'/offline.json'
    const meta=await fetch(manifest,{cache:'no-store',headers:{'X-Study-Direct':'1'},signal})
    if(!meta.ok)throw Error('未能取得本机资料清单，请重试。')
    await cache.put(manifest,meta)
    if((await cache.keys()).length!==total+1)throw Error('缓存校验失败，未能保存全部文件。')
    const record:SavedBundle={id:b.id,label:b.label,bytes:b.bytes,version:b.version,items:total,time:Date.now(),cache:name}
    signal.throwIfAborted()
    await cache.put(marker,new Response(JSON.stringify(record),{headers:{'Content-Type':'application/json'}}))
  }catch(e){
    await caches.delete(name)
    if(signal.aborted)throw Error('已取消保存，原有资料未变。')
    throw e
  }
  await Promise.allSettled(old.map(k=>caches.delete(k)))
})
export const checkBundle=(b:Bundle,progress:Saving,signal:AbortSignal)=>exclusive(async()=>{
  const local=(await installed()).find(s=>s.id===b.id)
  if(!local)throw Error('还没有可信的离线副本，请先保存。')
  if(local.version!==b.version)throw Error('资料版本不同，请先更新副本。')
  const c=await caches.open(local.cache)
  let done=0
  for(let i=0;i<b.files.length;i+=8){
    signal.throwIfAborted()
    await Promise.all(b.files.slice(i,i+8).map(async([url,size,digest])=>{
      const r=await c.match(url)
      if(!r)throw Error('离线副本不完整，请重新保存。')
      await verifyCopy(r,size,digest);done++
    }))
    progress(done,b.files.length)
  }
})
async function verifyCore(){
  const controller=navigator.serviceWorker?.controller
  if(!controller)return false
  return new Promise<boolean>(resolve=>{
    const channel=new MessageChannel()
    const finish=(ok:boolean)=>{clearTimeout(timer);channel.port1.close();resolve(ok)}
    const timer=setTimeout(()=>finish(false),3500)
    channel.port1.onmessage=e=>finish(e.data?.complete===true)
    controller.postMessage('MATH_VERIFY',[channel.port2])
  })
}
export async function inspectOffline(){
  const keys=await caches.keys()
  const [core,groups,saved,estimate]=await Promise.all([verifyCore(),manifests(),installed(),navigator.storage?.estimate()??Promise.resolve({} as StorageEstimate)])
  return {core,groups,saved,estimate,partials:website?0:keys.filter(k=>k.startsWith(prefix)&&!saved.some(s=>s.cache===k)).length}
}
export const removeIncomplete=()=>exclusive(async()=>{
  for(const key of (await caches.keys()).filter(k=>k.startsWith(prefix))){
    const c=await caches.open(key)
    if(!(await c.match(marker)))await caches.delete(key)
  }
})
