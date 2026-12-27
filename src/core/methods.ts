import type {Method,Track,Question} from './model'
import {inTrack} from './model'
import {methodList,independent,topicIds,topicIndex,titleOf,indexById,match,type Data} from './library'
import type {History} from './history'
import {complete} from './run'
import {chapterName} from './chapters'

const originals=indexById(independent.questions.filter(q=>q.focus))
export const exercisesOf=(m:Method)=>m.items.map(id=>originals.get(id)!)
export const methodChapter=(m:Method)=>originals.get(m.items[0])!.chapter
export const methodsFor=(track:Track)=>methodList.filter(m=>inTrack(m,track))
export const methodOf=(track:Track,id:string)=>methodList.find(m=>m.id===id&&inTrack(m,track))
export function relatedMethods(track:Track,chapter:string,topic?:string){
  const list=methodsFor(track)
  if(!topic)return list.filter(m=>methodChapter(m)===chapter)
  return list.filter(m=>m.topics.includes(topic)).sort((a,b)=>Number(methodChapter(b)===chapter)-Number(methodChapter(a)===chapter))
}
export function methodText(m:Method){
  return [m.title,m.cue,m.trap,chapterName(methodChapter(m)),...m.guide.flat(),...m.topics.flatMap(v=>[titleOf(v),topicIndex.get(v)?.aliases]),...exercisesOf(m).flatMap(q=>[q.focus!.title,q.prompt])].join(' ')
}
export function progressOf(m:Method,h:History){
  const scores=m.items.map(id=>h.reviews.get(id))
  const reviewed=scores.filter(Boolean).length
  const full=scores.filter(v=>v&&complete(v.latest.i)).length
  const retry=m.items.filter((_,i)=>scores[i]?.active)
  const fresh=m.items.filter((_,i)=>!scores[i])
  return {reviewed,full,retry,fresh,scores}
}
export function methodMatches(m:Method,h:History,status:string,query:string){
  const p=progressOf(m,h)
  if(status==='fresh'&&!p.fresh.length||status==='retry'&&!p.retry.length||status==='full'&&p.full<m.items.length)return false
  return !query||match(methodText(m),query)
}
export function methodPapers(m:Method,data:Data,max=5){
  // Avoid incidental overlap on a generic tag. Favor a match on the exercise's
  // principal topic or several shared topics within the same problem.
  const anchors=exercisesOf(m).map(q=>q.topic)
  const rows=data.bank.flatMap(q=>{
    if(!q.paper||q.kind!=='written'||!q.chapter.startsWith(m.subject))return []
    const shared=topicIds(q).filter(t=>m.topics.includes(t))
    const n=shared.filter(t=>anchors.includes(t)).length
    if(!n&&shared.length<2)return []
    const relevance=n*4+Number(anchors.includes(q.topic))*2+shared.length
    return [{q,relevance}]
  }).sort((a,b)=>b.relevance-a.relevance||b.q.paper!.year-a.q.paper!.year||a.q.paper!.no-b.q.paper!.no)
  const years=new Set<number>(),best:Question[]=[]
  for(const {q} of rows){
    if(years.has(q.paper!.year))continue
    years.add(q.paper!.year)
    best.push(q)
    if(best.length===max)break
  }
  return best
}
