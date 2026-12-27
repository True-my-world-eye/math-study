import {names,subjectName,type Book,type Track,type WorkbookSet,type Subject,type Topic} from './model'
import {pageUrl} from './books'
import {sectionSizes,volumes} from './volumes'
import type {Mark} from './drill'

export interface WorkbookItem {
  track:Track
  key:string
  group:WorkbookSet
  no:number
  question:Mark
  answer:Mark
}
export type Workbook={
  q:Book,a:Book,track:Track,groups:WorkbookSet[],items:WorkbookItem[],byKey:Map<string,WorkbookItem>,
  bySet:Map<string,WorkbookItem[]>,pages:Map<string,WorkbookItem[]>
}
const cache=new WeakMap<Book,Workbook>()
export const stageNames={b:'基础篇',s:'强化篇',t:'综合篇'}
export type Stage=keyof typeof stageNames
export const stageOf=(s:WorkbookSet)=>s.id[0] as Stage
export const partOf=(s:WorkbookSet)=>s.id.startsWith('t')?'':s.id[1] as Subject
export const shortTitle=(s:WorkbookSet)=>s.title.replace(/^第 \d+ 章\s*/,'')
export const setTitle=(s:WorkbookSet,t:Track)=>[stageNames[stageOf(s)],partOf(s)&&subjectName(s.id[1] as Subject,t),s.title].filter(Boolean).join(' · ')
export const workbookKey=(track:Track,set:string,no:number)=>'z'+track+'q-'+set+'-'+no
export const itemName=(v:WorkbookItem)=>names[v.track]+' 1000 题 · '+shortTitle(v.group)+' · 第 '+v.no+' 题'
export const itemInfo=(v:WorkbookItem)=>setTitle(v.group,v.track)+' · 题 '+v.question.page+' 页，解 '+v.answer.page+' 页'
export const setLink=(s:WorkbookSet)=>'/workbooks?set='+s.id
export const itemUrl=(v:WorkbookItem)=>'/workbooks/'+v.key
export const workbookUrl=(v:WorkbookItem,answer=false,page?:number)=>pageUrl('z'+v.track+(answer?'a':'q'),
  page??(answer?v.answer.page:v.question.page))+'?set='+v.group.id+'&q='+v.no

function valid(b:Book,point:Mark,from:number,to:number,prev?:Mark){
  const {page,x,y}=point
  return [page,x,y,from,to].every(Number.isInteger)&&from>0&&from<=page&&page<=to&&to<=b.count&&x>0&&x<10000&&y>0&&y<10000&&
    (!prev||prev.page<page||prev.page===page&&prev.y<y)
}
export function workbook(books:Book[],track:Track):Workbook|undefined{
  const q=books.find(b=>b.id==='z'+track+'q'),a=books.find(b=>b.id==='z'+track+'a'),groups=q?.shelf?.sets
  if(!a||!q||!groups||a.count!==volumes[a.id]||q.count!==volumes[q.id]||a.shelf?.scope!==String(track)||q.shelf?.scope!==String(track))return
  const saved=cache.get(q)
  if(saved?.a===a)return saved
  const bounds=sectionSizes[track]
  if(!Array.isArray(groups)||groups.length!==Object.keys(bounds).length)return
  const items:WorkbookItem[]=[],byKey=new Map<string,WorkbookItem>(),bySet=new Map<string,WorkbookItem[]>(),pages=new Map<string,WorkbookItem[]>()
  for(const s of groups){
    if(!Array.isArray(s?.items)||s.items.length!==bounds[s.id]||bySet.has(s.id))return
    const list:WorkbookItem[]=[]
    for(let j=0;j<s.items.length;j++){
      const row=s.items[j]
      if(!Array.isArray(row)||row.length!==6)return
      const [p,x,y,r,u,v]=row,no=j+1
      const question={page:p,x,y},answer={page:r,x:u,y:v}
      const prev=items.at(-1)
      if(!valid(q,question,s.fromPage,s.toPage,prev?.question)||!valid(a,answer,s.answerFrom,s.answerTo,prev?.answer))return
      const key=workbookKey(track,s.id,no)
      const item={track,group:s,question,answer,key,no}
      list.push(item)
      items.push(item)
      byKey.set(key,item)
      for(const id of [q.id+'-'+p,a.id+'-'+r]){
        if(!pages.has(id))pages.set(id,[])
        pages.get(id)!.push(item)
      }
    }
    bySet.set(s.id,list)
  }
  const index={q,a,track,groups,items,byKey,bySet,pages}
  cache.set(q,index)
  return index
}

export function workbookLocation(index:Workbook,id:string,page:number,set:string,no:number){
  if(id!==index.a.id&&id!==index.q.id)return
  const answer=id===index.a.id
  const here=index.pages.get(id+'-'+page)??[]
  const side=answer?'answer':'question'
  const item=index.byKey.get(workbookKey(index.track,set,no))
  const group=here[0]?.group??index.groups.find(s=>answer?page>=s.answerFrom&&page<=s.answerTo:page>=s.fromPage&&page<=s.toPage)
  const list=index.bySet.get(item?.group.id??'')
  const previous=list?.[no-2],next=list?.[no]
  const end=next?.[side].page??(answer?item?.group.answerTo:item?.group.toPage)
  const active=item&&group===item.group&&end&&item[side].page<=page&&page<=end?item:undefined
  const mark=active&&page===active[side].page?active[side]:undefined
  return {index,here,group,active,answer,mark,previous,next}
}
export type WorkbookLocation=NonNullable<ReturnType<typeof workbookLocation>>

// Keep the source's chapter numbering. Only narrow a many-to-many link when a subsection is known.
function moreSpecific(topic:Topic){
  const id=topic.id
  switch(topic.chapter){
    case 'c01':return ['limit-def','recurrence'].includes(id)?'02':'01'
    case 'c02':return ['derivative','differentiable','join-diff','differential','tangent'].includes(id)?'03':'04'
    case 'c03':return ['rolle','lagrange','cauchy','taylor-bound','inequality'].includes(id)?'06':'05'
    case 'c05':return ['integral-bound','mean-integral'].includes(id)?'11':id==='riemann'?'08':'09'
    case 'c06':return ['work','pressure','centroid'].includes(id)?'12':'10'
    case 'c13':return ['marginal','elasticity'].includes(id)?'07':id==='surplus'?'12':'15'
    case 'l01':return id==='cofactor'?'02':'01'
    case 'l02':return id.startsWith('rank')?'04':'03'
    case 'l05':return ['eigen','trace','eigen-transform'].includes(id)?'07':'08'
    case 'p02':return id==='transform-dist'?'03':'02'
    case 'p03':return ['convolution','extreme-dist','ratio-dist'].includes(id)?'05':'04'
  }
}
export function setsFor(index:Workbook,chapter:string,topic?:Topic){
  const groups=index.groups.filter(s=>s.chapters.includes(chapter))
  const target=topic&&moreSpecific(topic)
  if(!target)return groups
  return groups.filter(g=>groups.filter(x=>x.id[0]===g.id[0]).length===1||g.id.endsWith(target))
}
