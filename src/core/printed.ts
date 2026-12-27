import printed from '../../content/reading/printed.json'
import related from '../../content/reading/related-pages.json'
import links from '../../.generated/printed-tags.json'
import type {Track} from './model'
import {fold,topicIndex} from './library'
import {tagTitle} from './practice'

const tags:Record<string,string[]>=links
const texts:{title:string,edition:string,pages:Partial<Record<string,number>>}[]=printed.texts
const support:Record<string,{topic:string,why:string}>=related
export function printedFor(id:string){
  const help=Object.hasOwn(support,id)?support[id]:undefined
  const target=help?.topic??id
  const pages=texts.flatMap(b=>{
    const n=b.pages[target]
    return typeof n==='number'?[{title:b.title,edition:b.edition,n}]:[]
  })
  return {pages,help}
}
export type Pointer={
  id:string,resource:'drill'|'workbook',title:string,series:'j'|'z',no:number,q:number,a:number,
  group:string,topics:string[],search:string
}
const cache=new Map<Track,Pointer[]>()
export function pointers(t:Track){
  const saved=cache.get(t)
  if(saved)return saved
  const rows=printed.orders[t-1] as [string,number,number,number,number][]
  const list=rows.map(([id,section,no,q,a]):Pointer=>{
    const group=printed.groups[section],topics=tags[id]
    const z=id.startsWith('z')
    const title=z?'张宇 · 经典 1000 题':(t===3?'2026':'2027')+' · 基础过关 660'
    const search=fold([title,group,...topics.flatMap(v=>[tagTitle(v),topicIndex.get(v)?.aliases])].join(' '))
    return {id,resource:z?'workbook':'drill',series:z?'z':'j',title,no,q,a,group,topics,search}
  })
  cache.set(t,list)
  return list
}
export function printMatch(row:Pointer,raw:string){
  return raw.trim().split(/\s+/).every(part=>{
    const q=part.normalize('NFKC')
    const no=/^第?(\d{1,3})题?$/.exec(q)
    if(no&&q!=='660')return Number(no[1])===row.no
    return row.search.includes(fold(q))
  })
}
