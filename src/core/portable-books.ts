import {z} from 'zod'
import {bindBookTopics,type BookTopics} from './library'
import type {Book,TextRow} from './model'
import type {ShelfReader} from './reader'
import type {PageWindows} from './windows'

const safe=z.string().regex(/^[a-z][a-z0-9-]{0,63}$/).refine(k=>!['constructor','prototype'].includes(k))
const id=z.string().regex(/^[a-z][a-z0-9]{0,15}$/).refine(k=>!['constructor','prototype'].includes(k))
const text=z.string().max(180)
const size=z.int().min(0).max(100000)
const number=z.int().min(1).max(9999)
const key=z.string().regex(/^[0-9a-f]{64}$/)
const positions=z.array(z.tuple([number,size,size,number,size,size])).max(4000)
const guide=z.strictObject({first:z.array(number),refs:z.array(z.array(size)),positions})
const sets=z.array(z.strictObject({
  id:safe,title:text,chapters:z.array(safe),fromPage:number,toPage:number,
  answerFrom:number,answerTo:number,items:positions
})).max(256)
const practice=z.strictObject({
  sections:z.array(z.strictObject({
    chapter:safe,title:text,start:number,end:number,kind:z.enum(['填空','选择']),stage:z.union([z.literal(0),z.literal(1),z.literal(2)]),
    bStart:number.optional()
  })),positions,answerEnds:z.array(number),quizzes:z.array(z.tuple([text,number,number])).optional()
})
const shelf=z.strictObject({
  author:text,scope:z.enum(['1','2','3','12','13','23','123']),subject:z.enum(['c','l','p','mixed']),
  short:text,cover:z.tuple([text,text]),chapters:z.record(safe,z.array(number)),
  ranges:z.array(z.tuple([number,number,z.int().min(-9999).max(9999)])),
  topics:z.record(safe,number).optional(),sets:sets.optional(),practice:practice.optional()
})
const catalog=z.array(z.strictObject({
  id,title:text,edition:text,kind:text,count:number,hash:key,
  toc:z.array(z.tuple([size,text,number])).max(4000),shelf:shelf.optional(),guide:guide.optional()
})).min(1).max(64)
const tags=z.record(id,z.strictObject({hash:key,tags:z.array(z.array(safe).min(1).max(4)).max(4000)}))
const paths=/^(?:catalog\.json|topics\.json|text\.json|[a-z][a-z0-9]{0,15}\/(?:windows\.json|[1-9]\d{0,3}\.webp))$/
const entries=z.array(z.tuple([z.string().regex(paths),z.int().positive().max(16*1024**2),key])).min(4).max(20000)
const invalid='文件不完整或格式不匹配，请选择复习室生成的 .mathbooks 书架。'
const damaged='读取失败。请检查文件是否损坏、被移动或被替换。'
const decode=(bytes:ArrayBuffer)=>new TextDecoder('utf-8',{fatal:true}).decode(bytes)
async function sha256(bytes:ArrayBuffer){
  const result=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,'0')).join('')
}
function json(bytes:ArrayBuffer):unknown{
  return JSON.parse(decode(bytes),(k,v)=>{
    if(k==='__proto__'||k==='constructor'||k==='prototype')throw Error(invalid)
    return v
  })
}
export async function readShelf(file:Blob):Promise<ShelfReader>{
  if(!globalThis.crypto?.subtle)throw Error('验证教材文件需要 HTTPS 网站或本机地址。')
  try{return await open(file)}catch{throw Error(invalid)}
}
async function open(file:Blob):Promise<ShelfReader>{
  // Read a fixed header and one small directory. Even a gigabyte-sized file
  // is never copied to an ArrayBuffer, browser storage or a service worker.
  const header=decode(await file.slice(0,85).arrayBuffer())
  const match=/^MATHBOOKS1\n(\d{8})\n([a-f0-9]{64})\n$/.exec(header)
  if(!match||file.size>8*1024**3)throw Error(invalid)
  const length=Number(match[1])
  if(length<8||length>2*1024**2||file.size<=85+length)throw Error(invalid)
  const index=await file.slice(85,85+length).arrayBuffer()
  if(await sha256(index)!==match[2])throw Error(invalid)
  const rows=entries.parse(json(index))
  const files=new Map<string,{start:number,end:number,sha:string}>()
  let offset=85+length
  for(const [name,n,sha] of rows){
    if(files.has(name)||offset+n>file.size)throw Error(invalid)
    files.set(name,{start:offset,end:offset+n,sha})
    offset+=n
  }
  if(file.size!==offset||!files.has('text.json'))throw Error(invalid)
  const load=async(path:string)=>{
    const row=files.get(path)
    if(!row)throw Error(damaged)
    const buf=await file.slice(row.start,row.end).arrayBuffer()
    if(await sha256(buf)!==row.sha)throw Error(damaged)
    return buf
  }
  const raw:Book[]=catalog.parse(json(await load('catalog.json')))
  const map:BookTopics=tags.parse(json(await load('topics.json')))
  const counts=new Map(raw.map(b=>[b.id,b.count]))
  if(counts.size!==raw.length||raw.reduce((a,b)=>a+b.count,0)>files.size)throw Error(invalid)
  for(const b of raw){
    if(b.toc.some(t=>t[2]>b.count))throw Error(invalid)
    for(let n=1;n<=b.count;n++)if(!files.has(b.id+'/'+n+'.webp'))throw Error(invalid)
  }
  for(const path of files.keys()){
    const [name,key]=path.split('/')
    if(key&&(!counts.has(name)||key!=='windows.json'&&Number.parseInt(key)>counts.get(name)!))throw Error(invalid)
  }
  const books=bindBookTopics(raw,map)
  if(books.some(b=>(b.guide||b.shelf?.sets||b.shelf?.practice)&&!b.tags))throw Error(invalid)
  let corpus:Promise<TextRow[]>|undefined
  const loadText=async()=>{
    const rows=json(await load('text.json'))
    const seen=new Set<string>()
    if(!Array.isArray(rows)||rows.length!==books.reduce((n,b)=>n+b.count,0))throw Error(damaged)
    for(const v of rows){
      if(!Array.isArray(v)||v.length!==3||!counts.has(v[0])||!Number.isInteger(v[1])||
        v[1]<1||v[1]>counts.get(v[0])!||typeof v[2]!=='string'||v[2].length>16000)throw Error(damaged)
      seen.add(v[0]+'/'+v[1])
    }
    if(seen.size!==rows.length)throw Error(damaged)
    return rows as TextRow[]
  }
  return {
    books,
    page:async(book,n)=>{
      if(!counts.has(book)||!Number.isInteger(n)||n<1||n>counts.get(book)!)throw Error(damaged)
      const b=await load(book+'/'+n+'.webp')
      const v=new Uint8Array(b)
      if(v.length<16||String.fromCharCode(...v.subarray(0,4))!=='RIFF'||String.fromCharCode(...v.subarray(8,12))!=='WEBP'||
        new DataView(b).getUint32(4,true)+8!==b.byteLength)throw Error(damaged)
      return new Blob([b],{type:'image/webp'})
    },
    // The exact page, crop bounds and edition are checked by clipList.
    windows:async book=>{
      if(!counts.has(book))throw Error(damaged)
      return json(await load(book+'/windows.json')) as PageWindows
    },
    text:()=>corpus??=loadText().catch(()=>{corpus=undefined;throw Error(damaged)})
  }
}
