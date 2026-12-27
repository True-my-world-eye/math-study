import {z} from 'zod'
import {type Track,type Question,introYears,currentYear,kinds,origin,names} from './model'
import {type History,type Profile,keyOf,historyOf} from './history'
import {activePersonal,type Data,dataFor,uniqueKey,topicIndex,topicIds,match,questionQuery,qText} from './library'
import {distinctEditions,hasHidden} from './select'
import {studyView,limitsOf} from './protection'
import {questionsOf} from './personal'
import type {RoomDB} from './store'
import {courseOrder} from './course'
import {asEntry,makeRun,sample} from './run'

const standard=['basic','method','annual'] as const
const sources=[...standard,'personal'] as const
const types=['choice','fill','written','judge'] as const
const year=z.int().min(1987).max(currentYear)
const distinct=<T>(a:T[])=>a.length===new Set(a).size
export const mixSchema=z.object({
  topics:z.array(z.string().min(1).max(96)).max(256).refine(distinct),
  main:z.boolean(),sources:z.array(z.enum(sources)).min(1).max(4).refine(distinct),
  kinds:z.array(z.enum(types)).max(4).refine(distinct),from:year,through:year,
  status:z.enum(['all','new','wrong','star','seen']),order:z.enum(['new','course','guided','latest','oldest']),studied:z.boolean().optional(),
  query:z.string().max(100),count:z.int().min(1).max(100)
}).strict().refine(v=>v.from<=v.through)
export const mixPresetSchema=z.object({id:z.uuid(),name:z.string().trim().min(1).max(50),filter:mixSchema}).strict()
export type Mix=z.infer<typeof mixSchema>
export type MixPreset=z.infer<typeof mixPresetSchema>
export type Pool=ReturnType<typeof findPool>
export const fitsTrack=(f:Mix,t:Track)=>f.topics.every(id=>topicIndex.get(id)?.scope.includes(String(t))===true)

export function topicSelection(data:Data,params:URLSearchParams){
  const chapter=params.get('chapter'),topic=params.get('topic'),s=params.get('subject')
  if(topic)return data.topicsMap.has(topic)?[topic]:undefined
  if(params.has('unit'))return courseOrder(data).units.find(u=>u.chapter.id===params.get('unit'))?.topics.map(tp=>tp.id)
  if(chapter||s){
    const topics=data.topics.filter(tp=>chapter?tp.chapter===chapter:tp.chapter.startsWith(s!)).map(tp=>tp.id)
    return topics.length?topics:undefined
  }
  return []
}
export function defaultMix(p:Profile,annual:boolean):Mix{
  return {topics:[],main:false,query:'',sources:annual&&p.includeAnnual?[...standard]:['basic','method'],
    kinds:[],from:introYears,through:currentYear,status:'all',order:'new',count:p.dailySize}
}
export const sourceOf=(q:Question)=>q.personal?'personal':q.paper?'annual':q.focus?'method':'basic'
export const sourceLabel={personal:'我的题目',annual:'历年真题',basic:'原创基础题',method:'原创大题'}
export function mixName(f:Mix,t:Track){
  const labels=f.topics.map(id=>topicIndex.get(id)!.title)
  const scope=labels.length?labels[0]+(labels.length>1?'等 '+labels.length+' 个考点':''):names[t]+'综合'
  return scope+(f.studied?' · 已读考点':'')+' · '+(f.kinds.length===1?kinds[f.kinds[0]]:f.sources.length===1?sourceLabel[f.sources[0]]:'混合练习')
}

// A match may be from a related topic, but the printed item and its score
// always belong to the original question. Repeated early editions count once.
export function examCounts(data:Data,from:number,through:number){
  const counts={year:0,hold:0,outside:0,repeated:0,usable:0}
  const keys=new Set<string>()
  for(const q of data.annual){
    const p=q.paper!,key=uniqueKey(q)
    if(p.year<from||p.year>through)counts.year++
    else if(data.holds.has(q.id)||data.reserved.includes(p.year))counts.hold++
    else if(p.outside||p.debated)counts.outside++
    else if(keys.has(key))counts.repeated++
    else {keys.add(key);counts.usable++}
  }
  return counts
}

export function findPool(data:Data,h:History,f:Mix){
  const ids=new Set(f.topics),query=questionQuery(f.query)
  const touched=new Set<string>()
  const ordered=f.order==='guided'?courseOrder(data).topics:data.topics
  const order=new Map(ordered.map((tp,i)=>[tp.id,i]))
  const read=f.studied?new Set(data.topics.filter(tp=>h.marks.get(keyOf(data.track,'topic',tp.id))?.read).map(tp=>tp.id)):undefined
  for(const r of h.recent)for(const item of r.items){
    const q=data.byId.get(item.qid)
    if(q)touched.add(uniqueKey(q))
  }
  for(const n of h.marks.values())if(n.kind==='question'&&(n.pending||n.inkAt)){
    const q=data.byId.get(n.id)
    if(q)touched.add(uniqueKey(q))
  }
  const candidates=f.sources.includes('personal')?[...activePersonal(data),...data.available]:data.available
  const results=candidates.filter(q=>{
    if(data.holds.has(q.id)||!f.sources.includes(sourceOf(q))||f.kinds.length&&!f.kinds.includes(q.kind))return false
    if(q.paper&&(q.paper.outside||q.paper.debated||q.paper.year<f.from||q.paper.year>f.through))return false
    // This is an additional intersection. A read primary topic alone cannot
    // admit a mixed question whose other tagged concepts are still unread.
    if(read&&!topicIds(q).every(id=>read.has(id)))return false
    if(ids.size&&!(f.main?ids.has(q.topic):topicIds(q).some(k=>ids.has(k))))return false
    const review=h.reviews.get(q.id)
    if(f.status==='star'&&!h.marks.get(keyOf(data.track,'question',q.id))?.star||
       f.status==='new'&&touched.has(uniqueKey(q))||
       f.status==='wrong'&&(!review?.active||!review.trigger||hasHidden(review.trigger.r,data.reserved))||
       f.status==='seen'&&!review)return false
    return !query||match(qText(q)+' '+kinds[q.kind]+' '+origin(q),query)
  })
  const rows=distinctEditions(results,h)
  const course=(a:Question,b:Question)=>(order.get(a.topic)??999)-(order.get(b.topic)??999)
  if(f.order==='course'||f.order==='guided')rows.sort(course)
  if(f.order==='oldest'||f.order==='latest')rows.sort((a,b)=>{
    if(!a.paper||!b.paper)return a.paper?-1:b.paper?1:course(a,b)
    return (a.paper.year-b.paper.year)*(f.order==='oldest'?1:-1)||a.paper.no-b.paper.no
  })
  const seen=new Set(rows.filter(q=>touched.has(uniqueKey(q))).map(q=>q.id))
  return {rows,seen,duplicates:results.length-rows.length,personal:rows.filter(q=>q.personal).length,fresh:rows.length-seen.size,annual:rows.filter(q=>q.paper).length}
}
export function nextMix(pool:Pool,f:Mix,avoid:string[]=[],random=Math.random){
  const used=new Set(avoid)
  const first=pool.rows.filter(q=>!used.has(q.id))
  const next=pool.rows.filter(q=>used.has(q.id))
  const pick=(list:Question[],n:number)=>f.order==='new'?sample(list,n,pool.seen,random):list.slice(0,n)
  const chosen=pick(first,f.count)
  return [...chosen,...pick(next,f.count-chosen.length)]
}
export function mergeSelection(profile:Profile,data:Data,rows:Question[]){
  const keys=new Set(profile.tray.map(id=>data.byId.get(id)).flatMap(q=>q?[uniqueKey(q)]:[]))
  const extras=rows.filter(q=>!keys.has(uniqueKey(q)))
  if(profile.tray.length+extras.length>100)throw Error('选题篮中已有 '+profile.tray.length+' 题，当前无法全部加入。请先整理原试卷或减少题数。')
  for(const q of extras)profile.tray.push(q.id)
  return extras.length
}

// Never replace the exact preview silently. Recompute in the same transaction
// that saves the run or appends to a draft. Other tabs may have started a test.
export async function commitMix(db:RoomDB,data:Data,raw:Mix,ids:string[],action:'practice'|'append'){
  const filter=mixSchema.parse(raw),t=data.track
  if(!fitsTrack(filter,t)||!ids.length||ids.length>filter.count||!distinct(ids))throw Error('请核对卷种、题数与选题')
  return db.transaction('rw',db.overviewTables(),async()=>{
    const {runs,notes,profile}=await db.overview(t)
    const current=studyView(dataFor(t,data.annual,[],profile.reserved,questionsOf(notes)),limitsOf(await db.restrictionKey()))
    const pool=findPool(current,historyOf(runs,notes),filter)
    const byId=new Map(pool.rows.map(q=>[q.id,q]))
    const rows=ids.map(id=>{
      const q=byId.get(id)
      if(!q)throw Error('选题范围或作答记录已更新，请刷新预览后再试。')
      return q
    })
    if(action==='append'){
      const added=mergeSelection(profile,current,rows)
      if(added){profile.updated=Date.now();await db.profiles.put(profile)}
      return {url:'/build?tray=1',added}
    }
    const run=makeRun(t,'practice',mixName(filter,t),rows.map(asEntry))
    run.mix=filter
    await db.runs.add(run)
    return {url:'/run/'+run.id}
  })
}
