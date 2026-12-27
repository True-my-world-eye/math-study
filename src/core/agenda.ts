import {checkLanes,checked,laneName} from './checks'
import {correctionRows,correctionVerdict,type CorrectionRow} from './corrections'
import {keyOf,historyOf,localDay,type CheckLane,type History,type Note,type Review} from './history'
import {ratingKey} from './formula-rating'
import {isExtended,uniqueKey,type Data} from './library'
import {currentYear,origin,type Track,type Question} from './model'
import {accessible,limitsOf,type Limits} from './protection'
import {asEntry,makeRun,type Run} from './run'
import {changeProgress,changeVerdict,inReview,passed,type ChangeProgress} from './changes'
import {stepProgress,stepVerdict,type StepProgress} from './step-cards'
import type {RoomDB} from './store'

export const agendaUrl='/agenda'
export const labels={check:'概念辨析',repair:'找错训练',step:'关键一步',change:'真题变式',formula:'公式自测',mistake:'错题重练'}
export type Category=keyof typeof labels
type TaskInfo={
  key:string,id:string,topic:string,chapter:string,title:string,at:number,day:string,due:boolean,
  previous:string,pending:boolean,stamp:string
}
type CheckTask={kind:'check',row:CorrectionRow,lane:CheckLane}
type RepairTask={kind:'repair',row:CorrectionRow}
type StepTask={kind:'step',q:Question,progress:StepProgress}
type ChangeTask={kind:'change',q:Question,progress:ChangeProgress}
type FlashTask={kind:'formula',level:number,prior:string}
type RetryTask={kind:'mistake',q:Question,review:Review,resume?:string,draft?:string}
export type ShortTask=TaskInfo&(CheckTask|RepairTask|StepTask|ChangeTask|FlashTask)
export type Retry=TaskInfo&RetryTask
export type Task=ShortTask|Retry
export const midnight=(date:string)=>new Date(date+'T00:00:00').getTime()
export const dateText=(day:string)=>+day.slice(5,7)+' 月 '+Number(day.slice(8))+' 日'
export const clockText=(at:number)=>new Date(at).toTimeString().slice(0,5)
export const nextText=(item:Task,day:string)=>{
  const a=item.day
  if(!a)return '还没练'
  return (a===day?'今天':(day.slice(0,4)===a.slice(0,4)?'':a.slice(0,4)+' 年 ')+dateText(a))+
    (item.kind==='formula'||item.kind==='mistake'?' '+clockText(item.at):'')
}
function order(a:Task,b:Task){
  return a.at-b.at||Number(b.pending)-Number(a.pending)||a.key.localeCompare(b.key)
}

function running(data:Data,h:History,allowed:(id:string)=>boolean){
  const res=new Map<string,string>()
  for(const run of h.recent){
    if(run.track!==data.track||run.state==='done'||!run.items.every(i=>allowed(i.qid)))continue
    run.items.forEach((it,j)=>{
      const key=uniqueKey(data.byId.get(it.qid)!)
      if(!res.has(key))res.set(key,'/run/'+run.id+'?at='+j)
    })
  }
  return res
}

export function schedule(data:Data,h:History,limits:Limits,includeAnnual:boolean,now=Date.now(),withNew=true){
  const today=localDay(now)
  const track=data.track
  const note=(k:Note['kind'],id:string)=>h.marks.get(keyOf(track,k,id))
  const free=(id:string)=>{
    const q=data.byId.get(id)
    return !!q&&!data.holds.has(id)&&(!q.paper||!data.reserved.includes(q.paper.year))&&accessible(q,limits)
  }
  const allowedRun=(r:Run)=>r.track===track&&r.state==='done'&&r.items.every(i=>free(i.qid))
  const finished=new Set(h.recent.filter(allowedRun).map(v=>v.id))
  const busy=running(data,h,free)
  const drafts=new Map<string,string>()
  const used=new Set<string>()
  for(const n of h.marks.values())if(n.track===track&&n.kind==='question'&&(n.pending||n.inkAt)){
    const q=data.byId.get(n.id)
    if(q&&free(q.id))drafts.set(uniqueKey(q),q.id)
  }
  for(const id of h.used){
    const q=data.byId.get(id)
    if(q)used.add(uniqueKey(q))
  }
  const tasks:Task[]=[]
  const withheld=new Set<string>()
  // Only timed reviews retain their hour. Date-only quizzes use local midnight.
  const make=(kind:Category,id:string,topic:string,chapter:string,title:string,stamp:string,
    due:string|number|undefined,previous:string,pending:boolean):TaskInfo=>{
    const at=typeof due==='number'?due:due?midnight(due):0
    return {key:kind+':'+id,id,topic,chapter,title,stamp,at,day:at?localDay(at):'',due:!!at&&at<=now,previous,pending}
  }
  for(const v of h.mistakes){
    if(!v.trigger||v.latest.r.track!==track||!finished.has(v.trigger.r.id)||!finished.has(v.latest.r.id)||!free(v.id))continue
    const q=data.byId.get(v.id)!
    const draft=drafts.get(uniqueKey(q))
    if(v.reviewAt<=now)withheld.add(uniqueKey(q))
    const item=v.latest.i
    const previous=v.streak?'跨日答对 '+v.streak+' 次':item.flag?'上次标记':
      (item.reason?item.reason+' · ':'')+(item.earned??0)+' / '+item.points+' 分'
    tasks.push({...make('mistake',q.id,q.topic,q.chapter,origin(q),v.latest.r.id,v.reviewAt,previous,true),
      kind:'mistake',q,review:v,resume:busy.get(uniqueKey(q)),draft})
  }
  for(const row of correctionRows(data,h,now)){
    const {topic:{id,title,chapter},progress:g,p,c,reading}=row
    const last=g.latest
    if(last||withNew){
      const tried=last?checkLanes.filter(k=>last[k]!==undefined):[]
      const lane=g.miss??g.suggest
      const result=tried.map(k=>laneName[k]+({ok:'答对',miss:'选错',read:'看过解析',blank:''})[checked(reading,k,last?.[k])]).join(' · ')
      tasks.push({...make('check',id,id,chapter,title,reading.stamp,g.next,result,g.pending),kind:'check',row,lane})
    }
    if(p.latest||withNew)tasks.push({...make('repair',id,id,chapter,title,c.stamp,p.next,
      p.latest?correctionVerdict(c,p.latest.line):'',p.pending),kind:'repair',row})
    const f=note('formula',id)
    if(f?.due||withNew)tasks.push({...make('formula',id,id,chapter,title,'formula',f?.due,
      f?.due?f.level?'上次记得':'上次忘记':'',!f?.level),kind:'formula',level:f?.level??0,prior:ratingKey(f)})
  }
  const revisions=new Set([...drafts.keys(),...busy.keys()])
  const protectedStep=new Map<string,string>()
  for(const q of data.annual){
    if(!q.paper||(!q.teaching?.card&&!q.teaching?.transferStamp))continue
    const n=note('question',q.id)
    if(!withNew&&!n?.step&&!n?.change||!free(q.id))continue
    const group=uniqueKey(q)
    const linked=withheld.has(group)||revisions.has(group)
    const fresh=withNew&&includeAnnual&&!isExtended(q)&&q.paper.year<currentYear&&!linked
    const add=(entry:ShortTask)=>{
      if(linked){
        const draft=drafts.get(group)
        protectedStep.set(entry.key,busy.get(group)??(draft?'/question/'+draft:''))
      }
      tasks.push(entry)
    }
    if(n?.step||fresh&&!used.has(group)){
      const s=stepProgress(q,h,today)
      if(s&&(s.latest||fresh&&!used.has(group)))add({
        ...make('step',q.id,q.topic,q.chapter,origin(q),s.card.stamp,s.next,
          s.latest?stepVerdict(s.card,s.latest.line):'',s.pending),kind:'step',progress:s,q
      })
    }
    // Suggest a new variation only after a graded attempt at this edition.
    if(n?.change||fresh&&h.used.has(q.id)){
      const c=changeProgress(q,h,today)
      if(c&&(c.latest||fresh&&h.used.has(q.id)))add({
        ...make('change',q.id,q.topic,q.chapter,origin(q),c.stamp,c.next,
          c.latest?changeVerdict(c.latest.line):'',c.pending),kind:'change',progress:c,q
      })
    }
  }
  const byKey=new Map(tasks.map(v=>[v.key,v]))
  const planned=tasks.filter(v=>v.at).sort(order)
  const due=planned.filter(v=>v.due)
  return {planned,due,tasks,byKey,track,today,protectedStep,now}
}
export type Schedule=ReturnType<typeof schedule>
export function canMix(v:Task,s:Schedule):v is ShortTask{
  return v.kind!=='mistake'&&!s.protectedStep.has(v.key)
}
export function readyOriginals(list:Task[],size:number){
  const found=new Set<string>()
  const rows:Retry[]=[]
  for(const v of list){
    if(rows.length>=size)break
    if(v.kind!=='mistake'||!v.due||v.resume||v.draft||found.has(uniqueKey(v.q)))continue
    found.add(uniqueKey(v.q))
    rows.push(v)
  }
  return rows
}
export async function startRetry(db:RoomDB,data:Data,requested:Retry[],now=Date.now()){
  return db.transaction('rw',db.overviewTables(),async()=>{
    const [context,guard]=await Promise.all([db.overview(data.track),db.restrictionKey()])
    const current=schedule(data,historyOf(context.runs,context.notes),limitsOf(guard),context.profile.includeAnnual,now,false)
    const ids=new Set(requested.map(v=>v.key))
    const available=readyOriginals(current.due.filter(v=>ids.has(v.key)),requested.length)
    if(!available.length||available.length!==requested.length||requested.some(v=>current.byKey.get(v.key)?.stamp!==v.stamp)){
      throw Error('可重练的原题有变动，请回到日历核对。')
    }
    const run=makeRun(data.track,'retry','复习日历 · 到期原题',available.map(v=>asEntry(v.q)),0,undefined,now)
    await db.runs.add(run)
    return run
  })
}

export type Ticket={key:string,stamp:string,lane?:CheckLane,prior?:string}
export type Mix={track:Track,day:string,items:Ticket[],at:number}
export const batchSizes=[5,10,20] as const
export function makeMix(tasks:ShortTask[],s:Schedule,at=0):Mix{
  const items=tasks.map(v=>({
    key:v.key,stamp:v.stamp,...v.kind==='check'?{lane:v.lane}:v.kind==='formula'?{prior:v.prior}:{}
  }))
  return {track:s.track,day:s.today,items,at}
}
const mixKey=(v:ShortTask)=>v.kind==='step'||v.kind==='change'?'paper:'+uniqueKey(v.q):v.key
export function mixSize(ready:ShortTask[],size:number){
  return Math.min(size,new Set(ready.map(mixKey)).size,20)
}
export function mix(list:Task[],s:Schedule,fresh:boolean,size:number,random=Math.random){
  const pool=list.filter((v):v is ShortTask=>canMix(v,s)&&(fresh?!v.at:v.due))
  const chosen:ShortTask[]=[]
  const seen=new Set<string>(),steps=new Set<string>()
  // Preserve the oldest study date first. Within that date, prefer a new topic,
  // then a change of task type and chapter. Randomize only among equal ranks.
  while(pool.length&&chosen.length<Math.min(size,20)){
    const last=chosen.at(-1)
    let best=Infinity,day='',index=-1,tie=0
    for(const [j,v] of pool.entries()){
      if(steps.has(mixKey(v)))continue
      const rank=Number(seen.has(v.topic))*16+Number(last?.kind===v.kind)*8+
        Number(last?.chapter===v.chapter)*4+Number(last?.chapter[0]===v.chapter[0])*2+
        Number(!v.pending&&!!v.at)
      if(index===-1||v.day<day||v.day===day&&rank<best){
        index=j;day=v.day;best=rank;tie=1
      }else if(v.day===day&&rank===best&&random()<1/++tie)index=j
    }
    if(index===-1)break
    const [selected]=pool.splice(index,1)
    chosen.push(selected)
    seen.add(selected.topic)
    steps.add(mixKey(selected))
  }
  return makeMix(chosen,s)
}
// History entries contain only references. Rebuild the questions from live data
// on every render, even after a back navigation or a change in another tab.
export function readMix(value:unknown,s:Schedule){
  const m=value as Mix
  if(!m||m.track!==s.track||m.day!==s.today||!Array.isArray(m.items)||!m.items.length||m.items.length>20||
    !Number.isInteger(m.at)||m.at<0||m.at>m.items.length)return
  const items:ShortTask[]=[],seen=new Set<string>()
  for(const pick of m.items){
    const row=pick&&s.byKey.get(pick.key)
    if(!row||!canMix(row,s)||row.stamp!==pick.stamp||seen.has(mixKey(row)))return
    if(row.kind==='check'){
      if(!pick.lane||!checkLanes.includes(pick.lane))return
      items.push({...row,lane:pick.lane})
    }else{
      if(row.kind==='formula'&&(typeof pick.prior!=='string'||!/^\d{1,15}\/[0-6]$/.test(pick.prior)))return
      items.push(row)
    }
    seen.add(mixKey(row))
  }
  return {mix:m,items}
}
export function resultOf(v:ShortTask,pick:Ticket){
  switch(v.kind){
    case 'check':{
      const status=checked(v.row.reading,v.lane,v.row.progress.tried?.[v.lane])
      if(status==='blank')return
      return {ok:status==='ok',label:{ok:'首答正确',miss:'首答有误',read:'先看解析'}[status]}
    }
    case 'repair':{
      const {p,c}=v.row
      if(p.today)return {ok:p.today.line===c.at,label:correctionVerdict(c,p.today.line)}
      return
    }
    case 'step':{
      const {today,card}=v.progress
      if(today)return {ok:!!card.choices[today.line]?.correct,label:stepVerdict(card,today.line)}
      return
    }
    case 'change':{
      const {today}=v.progress
      if(today&&today.line!==inReview)return {ok:today.line===passed,label:changeVerdict(today.line)}
      return
    }
    case 'formula':
      if(v.prior!==pick.prior&&v.at)return {ok:v.level>0,label:v.level?'记得':'忘记了'}
  }
}
