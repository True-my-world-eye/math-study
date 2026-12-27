import {newId} from './edition'
import {checkRows,checked,type CheckRow} from './checks'
import {draftTime,localDay,freshProfile,historyOf,keyOf,type CheckLane,type DayLesson,type History,type Profile,type Review} from './history'
import {isExtended,hasTopic,uniqueKey,topicIndex,type Data} from './library'
import {reviewLimits,reviewable,missedSteps,type Limits} from './atlas'
import {currentYear,type Track,type Question} from './model'
import {asEntry,makeRun,type Run} from './run'
import {hasHidden} from './select'
import type {RoomDB} from './store'

export const todayUrl=(id?:string)=>'/study/today'+(id?'?topic='+id:'')
export const activeDay=(p:Profile,now=Date.now())=>p.today?.day===localDay(now)?p.today:undefined
export type Need={q:Question,review:Review,due:boolean,step?:ReturnType<typeof missedSteps>[number]}
export type Target={row:CheckRow,needs:Need[],rank:number,seen:number,lane:CheckLane}
const starts={1:'derivative',2:'equivalent',3:'marginal'}
function permitted(q:Question,data:Data,limits:Limits){
  return !limits.exams.has(q.id)&&(!q.paper||!isExtended(q)&&reviewable(q,data,limits))
}
/** Only recommend from finished work. Never turn a hidden question or an
 * unfinished assessment into a suggested step, score, or lesson. */
export function recommendations(data:Data,h:History,limits:Limits,now=Date.now()){
  const issues=new Map<string,Need[]>()
  const saved=new Map<string,number>()
  for(const n of h.marks.values())if(n.kind==='topic'&&n.track===data.track&&n.seen)saved.set(n.id,n.seen)
  const eligibleRuns=new Set(h.recent.filter(r=>r.state==='done'&&r.track===data.track&&!hasHidden(r,data.reserved)&&
    r.items.every(i=>{
      const q=data.byId.get(i.qid)
      return !!q&&(!q.paper||reviewable(q,data,limits))
    })).map(r=>r.id))
  for(const v of h.mistakes){
    const q=data.byId.get(v.id)
    if(!q||!v.trigger||!eligibleRuns.has(v.trigger.r.id)||!eligibleRuns.has(v.latest.r.id)||!permitted(q,data,limits))continue
    if(!issues.has(q.topic))issues.set(q.topic,[])
    const step=missedSteps(q,h)[0]
    issues.get(q.topic)!.push({q,review:v,due:v.reviewAt<=now,step})
  }
  const choice=(row:CheckRow,needs:Need[],seen:number)=>{
    const {progress:g,topic}=row
    if(needs.some(v=>v.due))return 0
    if(g.due)return 1
    if(g.pending)return 2
    if(needs.length)return 3
    if(!g.latest&&(seen||row.star||row.read))return 4
    if(!g.latest)return topic.id===starts[data.track]?5:6
    if(!g.tried&&!g.passed)return 7
    return g.tried?9:8
  }
  return checkRows(data,h,now).map(row=>{
    const id=row.topic.id,needs=issues.get(id)??[],seen=saved.get(id)??0
    needs.sort((a,b)=>Number(b.due)-Number(a.due)||Number(!!b.step)-Number(!!a.step)||a.review.reviewAt-b.review.reviewAt)
    const g=row.progress
    const lane=g.due&&g.miss?g.miss:g.suggest
    return {row:{...row,errors:needs.map(n=>n.q.id)},needs,rank:choice(row,needs,seen),seen,lane}
  }).sort((a,b)=>a.rank-b.rank||
    (a.rank===0?a.needs[0].review.reviewAt-b.needs[0].review.reviewAt:0)||
    (a.row.progress.next??'').localeCompare(b.row.progress.next??'')||b.seen-a.seen)
}

export function reason(target:Target){
  const {rank,needs,row}=target
  if(rank===0)return needs[0].step?'上次失分的步骤到期了，先试着自己写出来。':'错题到期了，合上答案再试一次。'
  if(rank===1)return '今天轮到这个概念复习了，先试一题。'
  if(rank===2)return '上次首答还需回看，换个问法再试。'
  if(rank===3)return needs[0].step?'从上次失分的那一步重新推导。':'有失分或标记的题，先用一道小题找原因。'
  if(rank===4)return row.star?'收藏过的考点，还没做过辨析。':'读过这个考点，试着独立判断一次。'
  if(rank===5||rank===6)return '先试一道辨析，再看图解和例题。'
  return row.progress.passed?'用一道综合题试试能否独立应用。':'已有首答，换道题检验能否用出来。'
}
export function lessonRun(lesson:DayLesson|undefined,data:Data,h:History,limits:Limits){
  if(!lesson?.run)return
  const r=h.recent.find(v=>v.id===lesson.run)
  return r&&r.track===data.track&&r.mode==='practice'&&r.items.length<=3&&r.items.every(i=>{
    const q=data.byId.get(i.qid)
    return !!q&&hasTopic(q,lesson.topic)&&permitted(q,data,limits)
  })?r:undefined
}
export type PracticePick={q:Question,why:'基础'|'错题重练'|'分步大题'|'真题应用'|'巩固',newToTrack:boolean}
export function practicePicks(target:Target,data:Data,h:History,limits:Limits,annual:boolean){
  const id=target.row.topic.id
  const busy=new Set(h.recent.flatMap(v=>v.state==='done'?[]:v.items.map(i=>i.qid)))
  const used=new Set(h.recent.flatMap(v=>v.items.map(i=>i.qid)))
  const exposure=new Set(data.annual.filter(q=>used.has(q.id)).map(uniqueKey))
  const available=data.bank.filter(q=>hasTopic(q,id)&&permitted(q,data,limits)&&!busy.has(q.id)&&
    (!q.paper||annual&&q.paper.year<currentYear)&&!draftTime(h.marks.get(keyOf(data.track,'question',q.id))))
  const chosen:PracticePick[]=[]
  const same=(q:Question,v:Question)=>uniqueKey(q)===uniqueKey(v)||!!q.teaching?.twins?.includes(v.id)
  const newToTrack=(q:Question)=>!used.has(q.id)&&!exposure.has(uniqueKey(q))&&!q.teaching?.twins?.some(k=>used.has(k))
  const arrange=(q:Question)=>Number(!newToTrack(q))*64+Number(q.topic!==id)*16+Number(q.kind==='written'&&!q.focus)*3+
    (q.focus?.stage??0)+Number(q.kind==='fill')
  const priority=(a:Question,b:Question)=>arrange(a)-arrange(b)||(b.paper?.year??0)-(a.paper?.year??0)||
    (h.reviews.get(a.id)?.latest.time??0)-(h.reviews.get(b.id)?.latest.time??0)
  available.sort(priority)
  function add(why:PracticePick['why'],match:(q:Question)=>boolean){
    const q=available.find(v=>match(v)&&!chosen.some(i=>same(i.q,v)))
    if(q&&chosen.length<3)chosen.push({q,why,newToTrack:newToTrack(q)})
  }
  const due=target.needs.find(n=>n.due&&available.includes(n.q))
  if(due)add('错题重练',q=>q===due.q)
  if(!due||due.q.kind==='written')add('基础',q=>!q.paper&&!q.focus&&q.kind!=='written')
  if(!due||due.q.kind!=='written')add('分步大题',q=>!!q.focus)
  add('真题应用',q=>!!q.paper)
  while(chosen.length<3){
    const count=chosen.length
    add('巩固',q=>!q.paper)
    if(chosen.length===count)break
  }
  return chosen
}

export function viewToday(data:Data,h:History,p:Profile,limits:Limits,now=Date.now()){
  const options=recommendations(data,h,limits,now)
  const saved=activeDay(p,now)
  const target=options.find(v=>v.row.topic.id===saved?.topic)??options[0]
  const run=lessonRun(saved,data,h,limits)
  const lane=saved?.lane??target.lane
  const result=checked(target.row.reading,lane,target.row.progress.tried?.[lane])
  return {options,target,saved,run,result,lane}
}
export type DailyView=ReturnType<typeof viewToday>
const changed='今天的课程或题目已变动，请核对后重新选择。'
function setDay(p:Profile,expected:string|undefined,topic:string,lane:CheckLane,now:number){
  const prev=activeDay(p,now)
  if(!topicIndex.get(topic)?.scope.includes(String(p.track))||!['basic','variant'].includes(lane))throw Error(changed)
  if(prev&&prev.topic===topic)return prev
  if(prev?.id!==expected)throw Error(changed)
  return p.today={id:newId(),day:localDay(now),topic,lane}
}
export async function pinLesson(db:RoomDB,t:Track,expected:string|undefined,topic:string,lane:CheckLane,now=Date.now()){
  return db.setProfile(t,profile=>{setDay(profile,expected,topic,lane,now)})
}
// Recompute the preview under the same transaction that creates the run.
// A second tab must get the existing run or a new preview, never a duplicate.
export async function beginLesson(db:RoomDB,data:Data,expected:string|undefined,id:string,lane:CheckLane,wanted:string[],now=Date.now()):Promise<Run>{
  return db.transaction('rw',db.overviewTables(),async()=>{
    const [profiles,active,track]=await Promise.all([db.profiles.toArray(),db.runs.where('state').equals('active').toArray(),db.overview(data.track)])
    const limits=reviewLimits(profiles,active)
    const h=historyOf(track.runs,track.notes)
    const profile=track.profile??freshProfile(data.track)
    const lesson=setDay(profile,expected,id,lane,now)
    if(lesson.run){
      const r=lessonRun(lesson,data,h,limits)
      if(!r)throw Error(changed)
      return r
    }
    const selected=recommendations(data,h,limits,now).find(n=>n.row.topic.id===id)
    if(!selected)throw Error(changed)
    const items=practicePicks(selected,data,h,limits,profile.includeAnnual).map(v=>asEntry(v.q))
    if(!items.length||wanted.length!==items.length||items.some((v,i)=>wanted[i]!==v.qid))throw Error(changed)
    const r=makeRun(data.track,'practice','今日一课 · '+selected.row.topic.title,items,0,undefined,now)
    lesson.run=r.id
    profile.updated=now
    await db.runs.add(r)
    await db.profiles.put(profile)
    return r
  })
}
