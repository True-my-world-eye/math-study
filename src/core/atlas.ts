import {belongsToChapter,hasTopic,isExtended,match,qText,questionQuery,type Data} from './library'
import {distinctEditions,questionYear} from './select'
import {complete,stepPoints} from './run'
import {keyOf,type History} from './history'
import {currentYear,introYears,kinds,origin,type Track,type Question} from './model'
import {allowed,type Limits} from './protection'
export {reviewLimits,allowed,type Limits} from './protection'
import type {Comparison} from './teaching'

export const atlasPath='/papers/solutions'
export const comparisonLink=(id:string)=>'/papers/compare/'+id
export const atlasLink=(topic:string)=>atlasPath+'?topic='+encodeURIComponent(topic)
export function solutionLink(id:string,step?:number){
  return '/question/'+id+'?view=guide'+(step===undefined?'':'&step='+step)
}
export const trackOf=(id:string)=>Number(id[1]) as Track
export const reviewable=(q:Question,d:Data,limits:Limits)=>!!q.paper&&!!q.teaching&&allowed([q.id,...q.teaching.twins??[]],d,limits)
export const keysOf=(c:Comparison)=>Object.keys(c.versions)
export const localItems=(c:Comparison,data:Data)=>keysOf(c).flatMap(k=>data.byId.get(k)??[])
export function canCompare(c:Comparison,data:Data,limits:Limits){
  if(!allowed([...keysOf(c),...c.also??[]],data,limits))return false
  const local=keysOf(c).filter(k=>trackOf(k)===data.track)
  return local.length>0&&local.every(id=>{
    const q=data.byId.get(id)
    return q?.paper?.stemVersion===c.versions[id]&&!!q.teaching?.comparisons?.some(row=>row.id===c.id)
  })
}
export function localComparisons(data:Data,limits:Limits){
  const available=new Map<string,Comparison>()
  for(const q of data.available)for(const c of q.teaching?.comparisons??[]){
    if(!available.has(c.id)&&canCompare(c,data,limits))available.set(c.id,c)
  }
  return [...available.values()]
}
export const early=(c:Comparison)=>keysOf(c).some(id=>questionYear(id)<introYears)
export const recall=(c:Comparison)=>keysOf(c).some(id=>questionYear(id)===currentYear)
export const extended=(c:Comparison)=>early(c)||!!c.extended
export const comparisonPeriod=(c:Comparison)=>recall(c)?'recall':extended(c)?'old':'common'
export const editions=(c:Comparison)=>new Set(keysOf(c).map(trackOf))
export function missedSteps(q:Question,h:History){
  const recent=h.reviews.get(q.id)?.latest.i
  if(!recent?.rubric||!q.teaching)return []
  const scores=recent.rubric
  const maximum=stepPoints(q,recent.points)
  if(maximum.length!==scores.length||maximum.length!==q.teaching.steps.length)return []
  return maximum.flatMap((v,j)=>scores[j]>=v?[]:[{j,earned:scores[j],maximum:v,title:q.teaching!.steps[j].title}])
}
export type AtlasFilter={
  subject:string,chapter:string,topic:string,period:string,year:string,kind:string,
  progress:string,feature:string,query:string,show:boolean,sort:string
}
export function guideText(q:Question){
  const g=q.teaching
  return g?[g.title,g.cue,g.setup,...g.steps.flatMap(s=>[s.title,s.body]),g.verify,g.alternative,g.card?.ask,...g.card?.choices.map(v=>v.why)??[],...g.transfer??[]].join(' '):''
}
export const archiveTag=(q:Question)=>q.paper?.year===currentYear?'recall':isExtended(q)?'old':'common'
export function atlasRows(data:Data,h:History,limits:Limits,f:AtlasFilter,drawn:(s:string)=>boolean){
  const items=data.available.filter(q=>reviewable(q,data,limits))
  const comparisons=localComparisons(data,limits)
  const links=new Set(comparisons.flatMap(keysOf))
  const year=+f.year,query=questionQuery(f.query)
  const matching=(q:Question)=>{
    if(f.subject&&!q.chapter.startsWith(f.subject)||f.chapter&&!belongsToChapter(q,f.chapter)||f.topic&&!hasTopic(q,f.topic))return false
    if(year&&year!==q.paper!.year||f.kind&&q.kind!==f.kind)return false
    const latest=h.reviews.get(q.id)
    if(f.progress==='new'&&latest||f.progress==='solved'&&(!latest||!complete(latest.latest.i))||
      f.progress==='review'&&!latest?.active||f.progress==='steps'&&!missedSteps(q,h).length||
      f.progress==='star'&&!h.marks.get(keyOf(data.track,'question',q.id))?.star)return false
    const g=q.teaching!
    if(f.feature==='change'&&!g.transferStamp||f.feature==='step'&&!g.card||f.feature==='diagram'&&!drawn(q.id)||f.feature==='second'&&!g.alternative||
      f.feature==='compare'&&!links.has(q.id)||f.feature==='replay'&&!q.replay||
      f.feature==='illustrated'&&!g.stem?.illustration||f.feature==='note'&&!q.paper!.correction)return false
    return true
  }
  const fits=(q:Question)=>!query||match([origin(q),kinds[q.kind],qText(q),f.feature==='change'?q.teaching?.transfer?.[0]:f.feature==='step'?q.teaching?.card?.ask:undefined,f.show?guideText(q):undefined].join(' '),query)
  const recent=(q:Question)=>h.reviews.get(q.id)?.latest.time??0
  const compare=(a:Question,b:Question)=>{
    if(f.sort==='review'&&recent(a)!==recent(b))return recent(b)-recent(a)
    if(f.sort==='points'&&a.points!==b.points)return b.points-a.points
    const delta=b.paper!.year-a.paper!.year
    return (f.sort==='asc'?-delta:delta)||a.paper!.no-b.paper!.no
  }
  const scope=(period:string)=>!f.period||f.period==='all'||f.period===period
  const unique=distinctEditions(items,h)
  const rows=unique.filter(q=>scope(archiveTag(q))&&matching(q)&&fits(q)).sort(compare)
  const scoped=comparisons.filter(c=>scope(comparisonPeriod(c)))
  const pairs=scoped.filter(c=>{
    const local=localItems(c,data)
    if(!local.some(matching))return false
    return !query||local.some(fits)||match([c.title,c.ask,f.show&&c.rule,...c.parts.flatMap(p=>f.show?[p.tag,p.why]:[])].join(' '),query)
  })
  const order=(c:Comparison)=>localItems(c,data).sort(compare)[0]
  pairs.sort((a,b)=>compare(order(a),order(b)))
  const years=[...new Set([...unique.filter(q=>scope(archiveTag(q))),...scoped.flatMap(c=>localItems(c,data))].map(q=>q.paper!.year))].sort((a,b)=>b-a)
  return {rows,pairs,years,links,all:unique.length}
}
