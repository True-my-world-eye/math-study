import {workbook,itemUrl,setTitle,shortTitle,stageOf,workbookUrl,type WorkbookItem} from './workbook'
import {getIndex,drillUrl,drillLabel,exerciseUrl,type DrillItem} from './drill'
import {foundationTitles,foundationUrl} from './foundations'
import {topicIndex,fold,type Data} from './library'
import {subjectName,type Book} from './model'
import type {Note} from './history'

export const tagTitle=(id:string)=>foundationTitles.get(id)??topicIndex.get(id)?.title??''
export const tagUrl=(id:string)=>foundationTitles.has(id)?foundationUrl(id):'/topic/'+id
export const topicPractice=(id:string)=>'/books/topics?topic='+id
export const chapterPractice=(chapter:string)=>'/books/topics?chapter='+chapter
export const practiceState=[['all','全部'],['todo','未练'],['read','已练'],['star','收藏'],['memo','笔记']] as const
export type PracticeNote=(kind:'workbook'|'drill',id:string)=>Note|undefined
export type BookItem=WorkbookItem|DrillItem
export const originalPage=(v:BookItem,answer=false,p?:number)=>'group'in v?workbookUrl(v,answer,p):exerciseUrl(v,answer,false,p)
export type BookCard={
  resource:'workbook'|'drill',id:string,path:string,source:'b'|'s'|'t'|'fill'|'choice',heading:string,
  section:string,info:string,q:Book,a:Book,v:BookItem,tags:string[],search:string
}
const cache=new WeakMap<Data,ReturnType<typeof indexBooks>>()
function indexBooks(data:Data){
  const cards:BookCard[]=[]
  const byTag=new Map<string,BookCard[]>(),byChapter=new Map<string,BookCard[]>()
  const byPath=new Map<string,BookCard>()
  function add(card:Omit<BookCard,'tags'|'search'>,slot:number){
    const values=card.q.tags?.[slot]
    const tags=values?.every(id=>data.topicsMap.has(id)||foundationTitles.has(id))?values:[]
    const search=fold([card.heading,card.section,card.info,card.v.no,...tags.flatMap(id=>[tagTitle(id),data.topicsMap.get(id)?.aliases])].join(' '))
    const item={...card,tags,search}
    byPath.set(card.path,item)
    if(!tags.length)return
    cards.push(item)
    const chapters=new Set<string>()
    for(const id of tags){
      if(!byTag.has(id))byTag.set(id,[])
      byTag.get(id)!.push(item)
      chapters.add(foundationTitles.has(id)?'pre':data.topicsMap.get(id)!.chapter)
    }
    for(const id of chapters){
      if(!byChapter.has(id))byChapter.set(id,[])
      byChapter.get(id)!.push(item)
    }
  }
  const t=data.track,book=workbook(data.books,t),guide=getIndex(data.books,t)
  if(book)book.items.forEach((v,slot)=>{
    const group=v.group,source=stageOf(group)
    add({resource:'workbook',id:v.key,path:itemUrl(v),source,heading:'1000 题 · '+({b:'基础篇',s:'强化篇',t:'综合篇'}[source]),
      section:shortTitle(group),info:setTitle(group,t),q:book.q,a:book.a,v},slot)
  })
  if(guide)for(const v of guide.items){
    const subject=subjectName(v.subject,t)
    add({resource:'drill',id:v.id,path:drillUrl(v),source:v.kind==='填空'?'fill':'choice',
      heading:'660 题 · '+drillLabel(v),section:v.title,info:[subject,v.title,drillLabel(v)].join(' · '),q:v.q,a:v.a,v},v.slot)
  }
  return {cards,byPath,byTag,byChapter,book,guide}
}
export function practice(data:Data){
  const hit=cache.get(data)
  if(hit)return hit
  const result=indexBooks(data)
  cache.set(data,result)
  return result
}
export const practiceSize=18
export const sources=[['','所有题册'],['z','1000 题 · 全册'],['b','1000 题 · 基础篇'],['s','1000 题 · 强化篇'],['t','1000 题 · 综合篇'],
  ['j','660 题 · 全册'],['fill','660 题 · 填空'],['choice','660 题 · 选择']] as const
export function filterCards(data:Data,params:URLSearchParams,note:PracticeNote,keep?:BookCard){
  const index=practice(data)
  const topic=params.get('topic')??'',chapter=params.get('chapter')??'',src=params.get('source')??''
  const mode=params.get('show')??'all',raw=params.get('find')?.slice(0,80)??''
  const keywords=raw.trim().split(/\s+/).map(fold).filter(Boolean)
  const main=params.get('main')==='1'
  const by=topic?index.byTag.get(topic):chapter?index.byChapter.get(chapter):index.cards
  const base=(by??[]).filter(v=>{
    if(main&&topic&&v.tags[0]!==topic)return false
    if(main&&!topic&&chapter&&(data.topicsMap.get(v.tags[0])?.chapter??'pre')!==chapter)return false
    if(src&&(src==='j'?v.resource!=='drill':src==='z'?v.resource!=='workbook':src!==v.source))return false
    return keywords.every(k=>v.search.includes(k))
  })
  const list=base.filter(v=>{
    if(v===keep||mode==='all')return true
    const state=note(v.resource,v.id)
    return mode==='read'?state?.read:mode==='todo'?!state?.read:mode==='star'?state?.star:mode==='memo'?!!state?.text:false
  })
  return {list,base,topic,chapter,src,main,mode,raw}
}
export function filteredUrl(v:BookCard,params:URLSearchParams){
  const p=new URLSearchParams(params)
  p.set('from','topics')
  p.delete('page')
  return v.path+'?'+p
}
export function backToTopics(params:URLSearchParams,i:number){
  const p=new URLSearchParams(params)
  p.delete('from')
  if(i>=practiceSize)p.set('page',String(Math.floor(i/practiceSize)+1))
  else p.delete('page')
  return '/books/topics'+(p.size?'?'+p:'')
}
