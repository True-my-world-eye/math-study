import {activePersonal,belongsToChapter,hasTopic,distinct,uniqueKey,match,questionQuery,qText,isExtended,type Data} from './library'
import {kinds,origin,type Question} from './model'
import {keyOf,type History} from './history'
import {complete} from './run'

export type Selection={
  subject:string,chapter:string,topic:string,source:string,kind:string,status:string,
  from:string,until:string,query:string,order?:string,lab?:string,editions?:boolean
}
// Prefer the most recently attempted copy. Scores, notes and drafts stay
// attached to individual booklets even when a list folds duplicates.
export function distinctEditions(rows:Question[],h:History){
  const preferred=new Map<string,Question>()
  const last=(q:Question)=>h.reviews.get(q.id)?.latest.time??-1
  for(const q of rows){
    const key=uniqueKey(q),prev=preferred.get(key)
    if(!prev||last(prev)<last(q))preferred.set(key,q)
  }
  return [...preferred.values()]
}
export function selectBank(data:Data,h:History,s:Selection){
  const rows=s.source==='personal'?activePersonal(data):s.source==='old'?data.available.filter(isExtended):s.source==='original'?data.original:data.bank
  const merge=s.source==='old'&&!s.editions
  const attempted=new Set<string>()
  if(merge&&s.status==='new')for(const q of rows)if(h.used.has(q.id))attempted.add(uniqueKey(q))
  const selected=rows.filter(q=>{
    if(data.holds.has(q.id)||attempted.has(uniqueKey(q)))return false
    if(s.lab&&(!q.replay||s.lab!=='all'&&q.replay.lab!==s.lab))return false
    if(s.source==='annual'&&!q.paper||s.source==='method'&&!q.focus||s.source==='basic'&&(q.focus||q.paper))return false
    if(!q.chapter.startsWith(s.subject)||s.chapter&&!belongsToChapter(q,s.chapter)||s.topic&&!hasTopic(q,s.topic)||s.kind&&s.kind!==q.kind)return false
    if(s.from&&(!q.paper||q.paper.year<Number(s.from))||s.until&&(!q.paper||q.paper.year>Number(s.until)))return false
    const review=h.reviews.get(q.id)
    if(s.status==='new'&&review||s.status==='wrong'&&!review?.active||s.status==='correct'&&(!review||!complete(review.latest.i))||
       s.status==='draft'&&!h.marks.get(keyOf(data.track,'question',q.id))?.pending||s.status==='star'&&!h.marks.get(keyOf(data.track,'question',q.id))?.star)return false
    return !s.query||match(qText(q)+' '+kinds[q.kind]+' '+origin(q),questionQuery(s.query))
  })
  const year=(q:Question)=>q.paper?.year??0
  if(s.order==='time'||!s.order&&(s.source==='annual'||s.source==='old'))selected.sort((a,b)=>year(b)-year(a)||(a.paper?.no??0)-(b.paper?.no??0))
  else if(s.order==='topic'){
    const topicOrder=new Map(data.topics.map((tp,i)=>[tp.id,i]))
    selected.sort((a,b)=>(topicOrder.get(a.topic)??999)-(topicOrder.get(b.topic)??999)||year(b)-year(a))
  }
  return s.source==='old'?(merge?distinctEditions(selected,h):selected):distinct(selected)
}
export function questionYear(id:string){
  const match=/^p[123]-(\d{4})-\d{2}$/.exec(id)
  return match?Number(match[1]):0
}
export const isHidden=(id:string,reserved:number[])=>reserved.includes(questionYear(id))
export const hasHidden=(r:{items:{qid:string}[]},reserved:number[])=>r.items.some(i=>isHidden(i.qid,reserved))
export function yearVariants(rows:Question[]){
  return Array.from(new Set(rows.map(q=>q.paper?.variant??'')))
}
export const forVariant=(rows:Question[],variant:string)=>rows.filter(q=>q.paper?.variant===variant)
export const paperLink=(p:{year:number,variant?:string})=>'/paper/'+p.year+(p.variant?'?variant='+encodeURIComponent(p.variant):'')
export const variantTitle=(v:string)=>v?' · '+v+' 卷':''
export function conditions(s:Selection){
  return [s.query,s.topic,s.chapter,s.subject,s.source,s.kind,s.status,s.from,s.until,s.order,s.lab,s.editions].join('|')
}
