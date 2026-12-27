import {z} from 'zod'
import type {Track} from './model'
import type {RoomDB} from './store'
import {due} from './run'
import {holdFor,limitsOf} from './protection'
import {newId} from './edition'

// Points use four URL-safe characters at 12 bits per axis. Canvas coordinates
// are independent of window size and pixel density. Nothing is evaluated.
export const padWidth=1024,padHeight=768,maxPages=12,maxPageSize=200000
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const digits=new Int16Array(128).fill(-1)
for(let i=0;i<alphabet.length;i++)digits[alphabet.charCodeAt(i)]=i
export type Pen='k'|'b'|'r'|'e'
export type Point={x:number,y:number}
const unit=(v:number,size:number)=>Math.round(Math.max(0,Math.min(1,v/size))*4095)
export function packPoint({x,y}:Point){
  const a=unit(x,padWidth),b=unit(y,padHeight)
  return alphabet[a>>6]+alphabet[a&63]+alphabet[b>>6]+alphabet[b&63]
}
export function readPoint(line:string,j:number):Point{
  const n=(i:number)=>(digits[line.charCodeAt(i)]*64+digits[line.charCodeAt(i+1)])/4095
  return {x:n(j)*padWidth,y:n(j+2)*padHeight}
}
export const inkSize=(strokes:string[])=>strokes.reduce((n,s)=>n+s.length,0)
export const padKey=(t:Track,qid:string,run?:string)=>[t,run??'single',qid].join(':')
const line=z.string().min(5).max(maxPageSize).refine(s=>(s.length-1)%4===0&&/^[kbre][A-Za-z0-9_-]+$/.test(s))
export const pagesSchema=z.array(z.array(line).max(4000).refine(lines=>inkSize(lines)<=maxPageSize)).min(1).max(maxPages)
export const padSchema=z.object({
  key:z.string().max(150),track:z.union([z.literal(1),z.literal(2),z.literal(3)]),
  qid:z.string().min(1).max(95),run:z.uuid().optional(),revision:z.uuid(),
  updated:z.int().nonnegative().max(8640000000000000),pages:pagesSchema,
}).strict().refine(s=>s.key===padKey(s.track,s.qid,s.run))
export type Pad=z.infer<typeof padSchema>
export type InkHead={key:string,track:Track,qid:string,started:number}
export function headOf(record:Pad):InkHead|undefined{
  if(!record.run&&record.pages.some(page=>page.length)){
    const {key,track,qid,updated}=record
    return {key,track,qid,started:updated}
  }
}
export type PadAddress=Pick<Pad,'track'|'qid'|'run'>
export function nextPad(where:PadAddress,pages:string[][]):Pad{
  const {track,qid,run}=where
  return {track,qid,run,key:padKey(track,qid,run),revision:newId(),updated:Date.now(),pages}
}
export function savePad(db:RoomDB,record:Pad,expected?:string){
  return db.transaction('rw',db.pads,db.profiles,db.runs,db.padHeads,async()=>{
    const {track,qid,run,key}=record
    const original=await db.pads.get(key)
    if(original?.revision!==expected)throw Error('另一页改动了草稿。可先下载当前页，再读取已保存的版本。')
    if(run){
      const r=await db.runs.get(run)
      const item=r?.items.find(i=>i.qid===qid)
      if(!r||r.track!==track||r.state!=='active'||!item||item.openedAt!==undefined||due(r))throw Error('本题已经交卷或核对，无法再修改演算。')
    }else if(holdFor(qid,limitsOf(await db.restrictionKey())))throw Error('这道题正在考试或已保留，不能改动单题草稿。')
    const next=padSchema.parse({...record,updated:Math.max(Date.now(),(original?.updated??0)+1)})
    await db.pads.put(next)
    if(!run){
      const prev=original&&headOf(original),head=headOf(next)
      if(!prev&&head)await db.padHeads.put(head)
      if(prev&&!head)await db.padHeads.delete(key)
    }
  })
}
export async function attachPad(db:RoomDB,t:Track,qid:string,run:string){
  const key=padKey(t,qid),p=await db.pads.get(key)
  if(!p)return
  if(p.pages.some(page=>page.length))await db.pads.add(nextPad({track:t,qid,run},p.pages))
  await db.pads.delete(key)
  await db.padHeads.delete(key)
}
