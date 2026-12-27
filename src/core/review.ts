import {foundationTitles,foundationUrl} from './foundations'
import {workbook,itemName,itemInfo,itemUrl} from './workbook'
import {getIndex,drillInfo,exerciseUrl,drillUrl} from './drill'
import {chapterName} from './chapters'
import {type Data,titleOf,uniqueKey} from './library'
import {type Question,origin,kinds} from './model'
import {printBookmark} from './volumes'
import {pageParts,pageTitle,pageUrl,shortBook} from './books'
import {hasHidden,isHidden} from './select'
import {type History, type Note,type Review,historyOf,DAY,localDay} from './history'
import {inLabs} from '../labs/catalog'
import {complete,nextVariant} from './run'

export function unreserved(h:History,data:Data){
  const allowed=h.recent.filter(r=>!hasHidden(r,data.reserved)&&(
    r.state==='active'||r.items.every(i=>data.holds.get(i.qid)?.reason!=='reserved')
  ))
  return data.reserved.length||data.holds.size?historyOf(allowed,[...h.marks.values()].filter(n=>n.kind!=='question'||!isHidden(n.id,data.reserved)&&!data.holds.has(n.id))):h
}
export function resolveNote(n:Note,data:Data){
  const id=n.id
  if(n.kind==='foundation')return {name:foundationTitles.get(id)??'预备课',info:'数学预备知识',path:foundationUrl(id),missing:!foundationTitles.has(id)}
  if(!data.books.length&&(n.kind==='workbook'||n.kind==='drill')){
    const fallback=printBookmark(n.track,n.kind,id)
    if(fallback)return {...fallback,missing:false}
  }
  if(n.kind==='workbook'){
    const v=workbook(data.books,n.track)?.byKey.get(id)
    return {name:v?itemName(v):'1000 题 · '+id,info:v?itemInfo(v):'本机分册未加载',path:v?itemUrl(v):'/books',missing:!v}
  }
  if(n.kind==='drill'){
    const v=getIndex(data.books,n.track)?.byId.get(id)??getIndex(data.catalog)?.byId.get(id)
    return {name:'660 题 · 第 '+(v?.no??id.split('-').at(-1))+' 题',info:v?drillInfo(v):'本机分册未加载',path:v?v.q.id==='drill'?exerciseUrl(v):drillUrl(v):'/books',missing:!v}
  }
  if(n.kind==='page'){
    const [key,num]=pageParts(n.id)
    const b=data.books.find(x=>x.id===key)
    return {name:b?shortBook(b)+' · PDF '+num:'本机书页 '+n.id,info:b?pageTitle(b,num):'原书页仅在本机书架可用',path:pageUrl(key,num),missing:!b}
  }
  if(n.kind==='lab'){
    const l=inLabs(n.track).find(v=>v.id===id)
    return {name:l?.title??'未加载的实验',info:l?.sub??id,path:'/lab/'+id,missing:!l}
  }
  if(n.kind==='question'){
    const q=data.byId.get(id)
    return {name:q?q.paper||q.focus||q.personal?origin(q):titleOf(q.topic)+' · '+kinds[q.kind]:'本机题目 '+id,
      info:q?q.paper?titleOf(q.topic):chapterName(q.chapter):'本机题库未加载',path:'/question/'+id,missing:!q}
  }
  if(n.kind==='repair')return {name:titleOf(id),info:'找错训练',path:'/study/corrections?topic='+id,missing:!data.topicsMap.has(id)}
  if(n.kind==='check')return {name:titleOf(id),info:'概念辨析',path:'/study/checks?topic='+id,missing:!data.topicsMap.has(id)}
  const tp=data.topicsMap.get(id)
  return {name:titleOf(id),info:tp?chapterName(tp.chapter):'当前卷种无对应内容',path:'/'+n.kind+'/'+id,missing:!tp}
}
export function variants(reviews:Review[],data:Data,h:History){
  const seen=new Set(reviews.map(v=>{const q=data.byId.get(v.id);return q?uniqueKey(q):v.id})),out:Question[]=[]
  for(const v of reviews){
    const q=data.byId.get(v.id)
    if(!q)continue
    const variant=nextVariant(q,data.bank.filter(t=>!seen.has(uniqueKey(t))),h.used)
    if(variant){seen.add(uniqueKey(variant));out.push(variant)}
  }
  return out
}
export function activity(h:History,now=Date.now(),days=14){
  const map=new Map<string,{total:number,points:number,score:number,correct:number}>()
  for(const {time,i} of h.trials){
    const day=localDay(time)
    const group=map.get(day)??{total:0,points:0,score:0,correct:0}
    group.total++;group.points+=i.points;group.score+=i.earned??0
    if(complete(i))group.correct++
    map.set(day,group)
  }
  const noon=new Date(now).setHours(12,0,0,0)
  return Array.from({length:days},(_,i)=>{
    const date=localDay(noon-(days-1-i)*DAY)
    return {date,...map.get(date)??{total:0,points:0,score:0,correct:0}}
  })
}
export function lastMiss(v:Review){return v.trigger}
export const resourceName={repair:'找错训练',foundation:'预备课',check:'概念辨析',question:'试题',topic:'考点',formula:'公式',page:'教材页',lab:'实验与工具',drill:'660 习题',workbook:'1000 题'} as const
export function download(name:string,content:string,type='application/json'){
  const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download=name
  document.body.append(a);a.click();a.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),15000)
}
