import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {coreWorker} from './core-cache.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const dist=resolve(root,'dist'),site=resolve(root,'.local/site')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
await writeFile(resolve(dist,'start.html'),await readFile(resolve(dist,'index.html')))
const entries=(await readdir(dist,{recursive:true,withFileTypes:true})).filter(v=>v.isFile()&&v.name!=='sw.js')
const files=new Map()
for(const entry of entries){
  const path=resolve(entry.parentPath,entry.name)
  files.set(path.slice(dist.length+1).replaceAll('\\','/'),await readFile(path))
}
await writeFile(resolve(dist,'sw.js'),await coreWorker(files))
async function emit(kind,ids,pathsFor){
  const list=[]
  for(const [id,label] of ids){
    const paths=await pathsFor(id,label)
    const items=[]
    for(let i=0;i<paths.length;i+=24){
      items.push(...await Promise.all(paths.slice(i,i+24).map(async path=>{
        if(!/^[a-z0-9/-]+\.(webp|json)$/.test(path))throw Error('Unexpected resource path')
        const buf=await readFile(resolve(site,kind,path))
        return ['/local/'+kind+'/'+path,buf.byteLength,sha(buf)]
      })))
    }
    const bytes=items.reduce((n,v)=>n+v[1],0)
    console.log(label,items.length,'个文件，'+(bytes/1048576).toFixed(2)+' MiB')
    list.push({id,label,bytes,version:sha(JSON.stringify(items)).slice(0,16),files:items})
  }
  if(list.length)await writeFile(resolve(site,kind,'offline.json'),JSON.stringify(list))
}
if(existsSync(resolve(site,'papers/2.json'))){
  const ids=['1','2','3'].filter(n=>existsSync(resolve(site,'papers/'+n+'.json'))).map(n=>[n,['','数一','数二','数三'][Number(n)]+'历年真题与解析'])
  await emit('papers',ids,async n=>{
    const path=n+'.json',qs=JSON.parse(await readFile(resolve(site,'papers',path),'utf-8'))
    const guide=n+'/guide.json'
    const extension=await readFile(resolve(root,'.generated','coaching-'+n+'.json'))
    await writeFile(resolve(site,'papers',guide),extension)
    return [path,guide,...qs.flatMap(q=>['q','a'].flatMap(k=>q.paper[k].map((_,i)=>n+'/'+q.id+'-'+k+i+'.webp')))]
  })
}
if(existsSync(resolve(site,'books/catalog.json'))){
  const books=JSON.parse(await readFile(resolve(site,'books/catalog.json'),'utf-8'))
  const mapping=JSON.parse(await readFile(resolve(root,'.generated/book-topics.json'),'utf8'))
  const tags=Object.fromEntries(books.filter(b=>mapping[b.id]?.hash===b.hash).map(b=>[b.id,mapping[b.id]]))
  if(Object.keys(tags).length)await writeFile(resolve(site,'books/topics.json'),JSON.stringify(tags))
  await emit('books',books.map(b=>[b.id,[b.edition,b.title].filter(Boolean).join(' ')]),async id=>
    ['catalog.json','text.json',...(tags[id]?['topics.json']:[]),...(existsSync(resolve(site,'books',id,'windows.json'))?[id+'/windows.json']:[]),...Array.from({length:books.find(b=>b.id===id).count},(_,i)=>id+'/'+(i+1)+'.webp')])
}
