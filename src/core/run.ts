import {newId} from './edition'
import type {Mix} from './custom'
import type {Pattern} from './blueprint'
import type { Question, Track, Subject, Kind } from './model'
import { names, inTrack, subjectName, kinds } from './model'
import { compareNumber } from './numeric'
import { distinct, isExtended, hasTopic, uniqueKey } from './library'

export const modes={practice:'专项练习',retry:'错题重练',paper:'历年试卷',mock:'模拟考试',custom:'自组试卷',diagnosis:'基础摸底'} as const
export type Mode=keyof typeof modes
export const reasons=['概念不清','方法不熟','算错了','漏看条件','时间不够','没有思路','凭感觉选的','过程不确定','其他'] as const
export type Reason=(typeof reasons)[number]
export type Item={
  qid:string,points:number,response:string,flag:boolean,flaggedAt?:number,openedAt?:number,earned?:number,gradedAt?:number,
  reason?:Reason,mark?:'self'|'auto'|'empty',rubric?:number[],paperWork?:boolean
}
export type Run={
  id:string,track:Track,title:string,mode:Mode,pattern?:Pattern,mix?:Mix,lesson?:{topic:string,guided:boolean},items:Item[],cursor:number,
  state:'active'|'grading'|'done',created:number,updated:number,deadline?:number,
  handed?:number,finished?:number,expired?:boolean,year?:number
}
export type Entry={qid:string,points:number}
export const practiceMode=(mode:Mode)=>mode==='practice'||mode==='retry'
export const pointsSum=(items:{points:number}[])=>items.reduce((n,t)=>n+t.points,0)
export const earnedSum=(items:Item[])=>items.reduce((n,t)=>n+(t.earned??0),0)
export const asEntry=(q:Question):Entry=>({qid:q.id,points:q.points})
export const answered=(i:Item)=>!!i.response.trim()||!!i.paperWork
export const scored=(i:Item)=>i.earned!==undefined
export const complete=(i:Item)=>i.earned===i.points
export const statusTitle=(run:Run)=>({active:'进行中',grading:'待自评',done:'已完成'})[run.state]
export const due=(r:Run,now=Date.now())=>r.state==='active'&&!!r.deadline&&now>=r.deadline
export function duration(seconds:number,clock=false){
  const s=Math.max(0,Math.floor(seconds))
  const h=Math.floor(s/3600),m=Math.floor(s/60)%60
  if(clock)return [h,m,s%60].map(v=>String(v).padStart(2,'0')).join(':')
  return (h?h+' 时 ':'')+(m?m+' 分 ':'')+(!h&&!m||s%60?s%60+' 秒':'')
}
export function makeRun(track:Track,mode:Mode,title:string,entries:Entry[],minutes=0,year?:number,now=Date.now()):Run{
  if(!entries.length||entries.length>100||new Set(entries.map(e=>e.qid)).size!==entries.length)throw Error('请选择 1 至 100 道不重复的题目')
  if(entries.some(e=>!Number.isInteger(e.points)||e.points<1||e.points>150))throw Error('每题分值应为 1 至 150 的整数')
  if(!Number.isInteger(minutes)||minutes<0||minutes>720)throw Error('限时应为 0 至 720 分钟的整数')
  const deadline=minutes>0?now+minutes*60000:undefined
  return {id:newId(),track,title:title.trim().slice(0,80)||names[track]+' · '+modes[mode],mode,cursor:0,year,
    items:entries.map(({qid,points})=>({qid,points,flag:false,response:''})),
    state:'active',created:now,updated:now,deadline}
}
export function autoScore(q:Question,i:Item):number|undefined {
  if(i.paperWork)return
  if(!i.response.trim())return 0
  if(!q.answer)return
  if(q.kind==='choice'||q.kind==='judge')return q.answer===i.response?i.points:0
  if(q.kind==='fill'){
    const equal=compareNumber(i.response,q.answer)
    if(equal!==undefined)return equal?i.points:0
  }
}
function reveal(i:Item,q:Question,now:number){
  if(i.openedAt!==undefined)return
  i.openedAt=now
  const result=autoScore(q,i)
  if(result!==undefined){
    i.earned=result
    i.mark=answered(i)?'auto':'empty'
    i.gradedAt=now
  }
}
export type Operation=
  | {type:'answer',index:number,value:string}
  | {type:'paperWork'|'flag'|'reveal'|'go',index:number}
  | {type:'grade',index:number,value:number,rubric?:number[]}
  | {type:'reason',index:number,value?:Reason}
  | {type:'submit'|'expire'}

export function reduceRun(current:Run,op:Operation,byId:Map<string,Question>,now=Date.now()):Run{
  const timeout=due(current,now)
  if(op.type==='expire'&&!timeout)return current
  const r=structuredClone(current)
  const practice=practiceMode(r.mode)
  if(timeout||op.type==='submit'){
    if(r.state!=='active')return current
    for(const i of r.items){
      const q=byId.get(i.qid)
      if(!q)throw Error('试题资料暂不可用，无法核对本卷')
      reveal(i,q,now)
    }
    r.expired=timeout
    r.handed=timeout?r.deadline:now
    r.state='grading'
    r.cursor=Math.max(0,r.items.findIndex(i=>!scored(i)))
  }else if('index' in op){
    const i=r.items[op.index]
    if(!i||!Number.isInteger(op.index))return current
    const q=byId.get(i.qid)
    if(!q)throw Error('当前题库缺少这道题')
    if(op.type==='go')r.cursor=op.index
    else if(op.type==='flag'){
      i.flag=!i.flag
      if(i.flag)i.flaggedAt=now
      else{delete i.flaggedAt;if(complete(i))delete i.reason}
    }else if(op.type==='reason'&&scored(i)&&(!complete(i)||i.flag))i.reason=op.value
    else if(op.type==='grade'&&i.openedAt!==undefined&&(practice||r.state!=='active')){
      if(!Number.isInteger(op.value)||op.value<0||op.value>i.points)throw Error('自评分超出本题分值')
      if(op.rubric&&!validRubric(q,i.points,op.value,op.rubric))throw Error('分步得分与本题分值不符')
      i.earned=op.value
      i.mark='self'
      i.rubric=op.rubric
      i.gradedAt=i.gradedAt??now
      if(complete(i)&&!i.flag)delete i.reason
      if(r.state==='grading'&&r.items.some(v=>!scored(v))){
        const next=r.items.findIndex((v,j)=>j>op.index&&!scored(v))
        r.cursor=next>=0?next:r.items.findIndex(v=>!scored(v))
      }
    }else if(r.state==='active'&&i.openedAt===undefined){
      if(op.type==='answer'){
        const value=op.value.slice(0,5000)
        if((q.kind==='choice'||q.kind==='judge')&&value&&!(/^[ABCD]$/.test(value)&&!(q.kind==='judge'&&value>'B')))return current
        i.response=value
      }else if(op.type==='paperWork')i.paperWork=!i.paperWork
      else if(op.type==='reveal'&&practice)reveal(i,q,now)
      else return current
    }else return current
  }else return current
  if(r.state!=='done'&&r.items.every(scored)){
    r.state='done'
    r.handed??=now
    r.finished=now
  }
  r.updated=now
  return r
}

export function rubricWeights(points:number,count:number){
  if(count<1)return []
  return Array.from({length:count},(_,i)=>Math.floor(points/count)+Number(i>=count-points%count))
}
export function stepPoints(q:Question,total=q.points){
  if(!Number.isInteger(total)||total<1||total>150||q.kind!=='written')return []
  if(q.paper){
    const steps=q.teaching?.steps
    if(!steps?.length||!steps.every(s=>s.points))return []
    return distribute(steps.map(s=>s.points!),total)
  }
  if(q.steps.length>total)return []
  if(!q.focus)return rubricWeights(total,q.steps.length)
  return distribute(q.focus.credits,total)
}
export function distribute(raw:number[],total:number){
  if(!raw.length||raw.length>total||raw.some(n=>!Number.isInteger(n)||n<1))return []
  const sum=raw.reduce((a,b)=>a+b,0)
  if(total===sum)return raw.slice()
  // Preserve at least one mark for each step, with additional marks apportioned by weight.
  const quotas=raw.map(n=>n*total/sum)
  const points=quotas.map(n=>Math.max(1,Math.floor(n)))
  let difference=total-points.reduce((a,b)=>a+b,0)
  while(difference!==0){
    const sign=Math.sign(difference)
    let best=-Infinity,index=-1
    for(let i=0;i<points.length;i++){
      const need=sign*(quotas[i]-points[i])
      if((sign>0||points[i]>1)&&need>=best){best=need;index=i}
    }
    if(index<0)throw Error('无法拆分本题分值')
    points[index]+=sign
    difference-=sign
  }
  return points
}
export function validRubric(q:Question,total:number,earned:number,row:number[]){
  return fitsRubric(stepPoints(q,total),earned,row)
}
export function fitsRubric(maximum:number[],earned:number,row:number[]){
  return row.length>0&&row.length===maximum.length&&row.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=maximum[i])&&row.reduce((a,b)=>a+b,0)===earned
}

export function shuffle<T>(a:T[],random=Math.random){
  const rows=a.slice()
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[rows[i],rows[j]]=[rows[j],rows[i]]
  }
  return rows
}
// Match the current 22-item format. Each column is a subject in question order.
export function layout(t:Track){
  const sets:[Kind,string][]=t===2
    ? [['choice','ccccccclll'],['fill','cccccl'],['written','cccccl']]
    : [['choice','cccclllppp'],['fill','cccclp'],['written','cccclp']]
  return sets.flatMap(([kind,s])=>[...s].map((sub,i)=>({
    kind,subject:sub as Subject,points:kind!=='written'?5:i===0?10:12
  })))
}
export type Source='mix'|'original'|'annual'
export type MockOptions={freshOnly?:boolean,includeRecall?:boolean}
export function usedInRuns(runs:Run[],track:Track){
  return new Set(runs.filter(r=>r.track===track).flatMap(r=>r.items.map(i=>i.qid)))
}
export function mockInventory(track:Track,pool:Question[],source:Source,used=new Set<string>(),options:MockOptions={}){
  const candidates=pool.filter(q=>inTrack(q,track)&&!isExtended(q)&&(!q.paper||q.paper.track===track&&q.paper.year>=2008&&
    (options.includeRecall!==false||q.paper.year!==2027))&&(source==='mix'||(source==='annual')===!!q.paper))
  const seen=new Set(pool.filter(q=>used.has(q.id)).map(uniqueKey))
  const all=distinct(candidates)
  const fresh=all.filter(q=>!seen.has(uniqueKey(q)))
  const plan=layout(track)
  const rows=plan.flatMap(({kind,subject},i)=>{
    if(plan.slice(0,i).some(v=>v.kind===kind&&v.subject===subject))return []
    const need=plan.filter(v=>v.kind===kind&&v.subject===subject).length
    const fits=(q:Question)=>q.kind===kind&&q.chapter.startsWith(subject)
    const remain=fresh.filter(fits).length,total=all.filter(fits).length
    const missing=Math.max(0,need-(options.freshOnly?remain:total))
    return [{kind,subject,need,remain,total,missing}]
  })
  const sets=Math.min(...rows.map(v=>Math.floor(v.remain/v.need)))
  const gaps=rows.filter(v=>v.missing>0)
  const warning=gaps.map(v=>subjectName(v.subject,track)+kinds[v.kind]+'还差 '+v.missing+' 题').join('，')
  return {all,fresh,seen,sets,rows,warning}
}
export function mockExam(track:Track,pool:Question[],source:Source,used=new Set<string>(),random=Math.random,options:MockOptions={}):Entry[]{
  const {all,fresh,seen,warning}=mockInventory(track,pool,source,used,options)
  if(warning)throw Error(warning+'。请调整题源、保留年份或未入卷限制。')
  const available=shuffle(options.freshOnly?fresh:all,random)
  const selected=new Set<string>(),topics=new Set<string>()
  const times=new Map<string,number>(),units=new Set<string>()
  return layout(track).map(({kind,subject,points})=>{
    const choices=available.filter(q=>q.kind===kind&&q.chapter.startsWith(subject)&&!selected.has(q.id))
    if(!choices.length)throw Error('可用题目不足，试试混合来源或调整保留年份。')
    const cost=(q:Question)=>{
      const stage=q.focus?.stage
      // Hard priority for an unused source, then spread chapters and prefer
      // multi-step exercises over quick checks in the long-answer slots.
      const written=kind!=='written'||q.paper?0:stage===undefined?25:stage===0?10:0
      return Number(seen.has(uniqueKey(q)))*10000+Number(topics.has(q.topic))*150+Number(!!q.focus&&units.has(q.focus.method))*90+
        (times.get(q.chapter)??0)*12+Number(q.kind==='choice'&&!q.answer)*7+written
    }
    let q=choices.reduce((a,b)=>cost(a)<=cost(b)?a:b)
    if(source==='original'&&kind==='choice'&&!q.personal&&!q.paper&&q.answer){
      // One shuffled representative per available key, only among exact ties.
      // Never change an option or infer a quota from earlier answers.
      const best=cost(q),ties=new Map<string,Question>()
      for(const c of choices){
        if(!c.personal&&!c.paper&&c.answer&&!ties.has(c.answer)&&cost(c)===best)ties.set(c.answer,c)
      }
      if(ties.size>1)q=Array.from(ties.values())[Math.floor(random()*ties.size)]
    }
    selected.add(q.id)
    topics.add(q.topic)
    if(q.focus)units.add(q.focus.method)
    times.set(q.chapter,(times.get(q.chapter)??0)+1)
    return {qid:q.id,points}
  })
}
export function sample(pool:Question[],amount:number,used=new Set<string>(),random=Math.random){
  const candidates=shuffle(distinct(pool),random)
  const seen=new Set<string>()
  const first:Question[]=[],more:Question[]=[],other:Question[]=[]
  for(const q of candidates){
    if(used.has(q.id))other.push(q)
    else if(seen.has(q.topic))more.push(q)
    else {seen.add(q.topic);first.push(q)}
  }
  return [...first,...more,...other].slice(0,Math.max(0,Math.min(100,amount)))
}
export function nextVariant(q:Question,bank:Question[],used:Set<string>){
  const all=bank.filter(x=>hasTopic(x,q.topic)&&uniqueKey(x)!==uniqueKey(q)&&!isExtended(x))
  const cost=(x:Question)=>Number(used.has(x.id))*8+Number(x.topic!==q.topic)*4+Number(x.kind!==q.kind)*2+Number(!x.paper)
  return all.sort((a,b)=>cost(a)-cost(b)||(b.paper?.year??0)-(a.paper?.year??0))[0]
}
