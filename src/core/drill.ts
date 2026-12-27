import type {Book,PracticeSection,Subject,Track} from './model'
import {pageUrl} from './books'
import {chapterName,chapterById} from './chapters'
import {drillBlocks,drillId,volumes} from './volumes'

export type Mark={page:number,x:number,y:number}
export type DrillItem={
  no:number,id:string,slot:number,track:Track,subject:Subject,chapter:string,title:string,kind:'填空'|'选择',
  stage:0|1|2,groupLabel:''|'A'|'B',q:Book,a:Book,question:Mark,answer:Mark,answerEnd:number,ref:number
}
export type DrillIndex={
  items:DrillItem[],byPage:Map<string,DrillItem[]>,byNo:Map<number,DrillItem>,byId:Map<string,DrillItem>,
  selected:DrillItem[],answers:Map<string,number>,quizzes:[string,number,number][]
}
const cache=new WeakMap<Book[],Map<number,DrillIndex>>()
const valid=(v:Mark,max:number)=>[v.page,v.x,v.y].every(Number.isInteger)&&v.page>0&&v.page<=max&&v.x>0&&v.x<10000&&v.y>0&&v.y<10000
function after(v:Mark,prev?:Mark){
  return !prev||prev.page<v.page||prev.page===v.page&&prev.y<v.y
}
function original(b:Book):PracticeSection[]|undefined{
  const g=b.guide
  if(!g||g.first?.length!==18||!Array.isArray(g.refs)||g.positions?.length!==460)return
  return g.first.map((start,i)=>{
    const chapter='c0'+(1+i%9)
    return {start,end:(g.first[i+1]??461)-1,chapter,title:chapterName(chapter),kind:i>=9?'选择':'填空',stage:0}
  })
}
function addVolume(q:Book,a:Book,t:Track,first:number,last:number){
  const practice=q.shelf?.practice
  const legacy=q.id==='drill'
  if(!legacy&&(q.shelf?.scope!==String(t)||a.shelf?.scope!==String(t)))return
  const groups=legacy?original(q):practice?.sections
  const positions=legacy?q.guide?.positions:practice?.positions
  const size=last-first+1
  if(q.count!==volumes[q.id]||a.count!==volumes[a.id]||!Array.isArray(groups)||!Array.isArray(positions)||positions.length!==size)return
  if(!legacy&&practice?.answerEnds?.length!==size)return
  const list:DrillItem[]=[]
  for(const g of groups){
    const chapter=chapterById.get(g?.chapter)
    if(!chapter?.scope.includes(String(t))||!g.title||!['填空','选择'].includes(g.kind)||
      ![0,1,2].includes(g.stage)||!Number.isInteger(g.end)||g.start!==first+list.length||g.end<g.start||g.end>last||
      (g.bStart!=null&&(!Number.isInteger(g.bStart)||g.bStart<g.start||g.bStart>g.end)))return
    for(let no=g.start;no<=g.end;no++){
      const slot=no-first,row=positions[slot]
      if(!Array.isArray(row)||row.length!==6)return
      const [p,x,y,r,u,v]=row
      const question={page:p,x,y},answer={page:r,x:u,y:v}
      const answerEnd=legacy?(positions[slot+1]?.[3]??345):practice!.answerEnds[slot]
      if(!valid(question,q.count)||!valid(answer,a.count)||!after(question,list.at(-1)?.question)||!after(answer,list.at(-1)?.answer)||
        (q===a&&p>=positions[0][3])||!Number.isInteger(answerEnd)||answerEnd<r||answerEnd>a.count||answerEnd>(positions[slot+1]?.[3]??a.count))return
      const ref=legacy?q.guide?.refs[Number(g.chapter.slice(1))-1]:undefined
      list.push({no,id:drillId(q.id,no),slot,track:t,subject:chapter.subject,chapter:g.chapter,title:g.title,kind:g.kind,
        stage:g.stage,groupLabel:g.stage===0?'':g.bStart&&no>=g.bStart?'B':'A',
        question,answer,answerEnd,q,a,ref:ref?.slice(1).includes(no)?ref[0]:0})
    }
  }
  if(list.length===size)return list
}
// The no-track form only reads the original, separately indexed volume. A
// missing companion does not invalidate other, independently bound volumes.
export function getIndex(books:Book[],track?:Track):DrillIndex|undefined{
  const t=track??2,id=track??0
  const versions=cache.get(books)??new Map<number,DrillIndex>()
  const old=versions.get(id)
  if(old)return old
  const byPage=new Map<string,DrillItem[]>(),items:DrillItem[]=[],selected:DrillItem[]=[]
  const byNo=new Map<number,DrillItem>(),byId=new Map<string,DrillItem>(),answers=new Map<string,number>()
  const quizzes:DrillIndex['quizzes']=[]
  for(const [key,first,last] of drillBlocks[t]){
    if(!track&&key!=='drill')continue
    const q=books.find(b=>b.id===key),a=t===3?books.find(b=>b.id==='j3a'):q
    if(!q||!a)continue
    const rows=addVolume(q,a,t,first,last)
    if(!rows)continue
    if(t===3&&Array.isArray(q.shelf?.practice?.quizzes)){
      for(const quiz of q.shelf.practice.quizzes){
        if(Array.isArray(quiz)&&quiz.length===3&&typeof quiz[0]==='string'&&Number.isInteger(quiz[1])&&Number.isInteger(quiz[2])&&quiz[1]>=1&&quiz[1]<=q.count&&quiz[2]>=1&&quiz[2]<=a.count)quizzes.push(quiz)
      }
    }
    answers.set(a.id,q===a?rows[0].answer.page:1)
    for(const item of rows){
      items.push(item)
      byNo.set(item.no,item)
      byId.set(item.id,item)
      if(item.ref)selected.push(item)
      for(const page of [q.id+'-'+item.question.page,a.id+'-'+item.answer.page]){
        if(!byPage.has(page))byPage.set(page,[])
        byPage.get(page)!.push(item)
      }
    }
  }
  if(!items.length)return
  selected.sort((a,b)=>a.chapter.localeCompare(b.chapter)||a.no-b.no)
  const index={items,byPage,byNo,byId,selected,answers,quizzes}
  versions.set(id,index)
  cache.set(books,versions)
  return index
}
export const exerciseUrl=(v:DrillItem,answer=false,preferred=false,page?:number)=>
  pageUrl(answer?v.a.id:v.q.id,page??(answer?v.answer.page:v.question.page))+'?q='+v.no+(preferred&&v.ref?'&list=picked':'')
export const drillUrl=(v:DrillItem)=>'/drill/'+v.q.id+'-'+v.no
export const drillPart=(v:DrillItem)=>'/drill?part='+v.subject
export const drillLabel=(v:DrillItem)=>[v.stage===1?'一阶':v.stage===2?'二阶':'',v.kind+'题',v.groupLabel&&v.groupLabel+' 组'].filter(Boolean).join(' · ')
export function itemLocation(index:DrillIndex,page:number,id:number,book='drill'){
  const here=index.byPage.get(book+'-'+page)??[]
  const answer=page>=(index.answers.get(book)??Infinity)
  const original=index.byNo.get(id)
  const continued=answer&&original?.a.id===book&&page>original.answer.page&&page<=original.answerEnd
  const active=continued?original:here.find(v=>v.no===id)
  const mark=continued?undefined:answer?active?.answer:active?.question
  return {here,active,answer,mark}
}
export const drillInfo=(item:DrillItem)=>item.title+' · '+drillLabel(item)+' · PDF '+item.question.page+(item.ref?' · 基础篇推荐':'')
