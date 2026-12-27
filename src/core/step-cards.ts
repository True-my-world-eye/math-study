import {decisionProgress,addDecision,sameTrail,firstReveal} from './decision'
import {keyOf,localDay,type History} from './history'
import type {StepCard} from './teaching'
import type {Question} from './model'
import type {RoomDB} from './store'
import {limitsOf,checkHolds} from './protection'
import type {Trail} from './correction-model'

export const stepsUrl='/papers/solutions?view=steps'
export const stepLink=(id:string)=>'/question/'+id+'?view=step'
export const validChoice=(card:StepCard)=>card.choices.findIndex(v=>v.correct)
export const stepVerdict=(card:StepCard,line:number)=>line===firstReveal?'先看依据':line===validChoice(card)?'首选正确':'首选有误'
export function stepProgress(q:Question,h:History,day:string){
  const card=q.teaching?.card
  if(!card||!q.paper)return
  const trail=h.marks.get(keyOf(q.paper.track,'question',q.id))?.step
  const progress=decisionProgress({stamp:card.stamp,at:validChoice(card)},trail,day)
  const missed=h.reviews.get(q.id)?.active
  const rank=progress.due?(progress.pending?0:1):!progress.latest?(missed?2:3):progress.today?6:progress.pending?4:5
  return {card,trail,...progress,rank}
}
export type StepProgress=NonNullable<ReturnType<typeof stepProgress>>
export function stepRows(rows:Question[],h:History,day:string,mode:string,ordered:boolean){
  return practiceRows(rows,h,mode,ordered,q=>stepProgress(q,h,day))
}

export function practiceRows<T extends Pick<StepProgress,'due'|'pending'|'latest'|'today'|'rank'|'next'>>(
  rows:Question[],h:History,mode:string,ordered:boolean,get:(q:Question)=>T|undefined,extra?:(p:T)=>boolean
){
  const status=new Map<string,T>()
  const eligible=rows.filter(q=>{
    const s=get(q)
    if(!s)return false
    status.set(q.id,s)
    return true
  })
  const selected=eligible.filter(q=>{
    const p=status.get(q.id)!
    return mode==='worked'?h.reviews.has(q.id):mode==='due'?p.due:mode==='pending'?p.pending:mode==='new'?!p.latest:mode==='today'?p.today:
      mode==='attempted'?p.latest:mode==='wrong'?h.reviews.get(q.id)?.active:extra?extra(p):true
  })
  if(!ordered)selected.sort((a,b)=>{
    const x=status.get(a.id)!,y=status.get(b.id)!
    return x.rank-y.rank||(x.next??'').localeCompare(y.next??'')
  })
  return {eligible,selected,status}
}

export function recordStep(db:RoomDB,q:Question,day:string,line:number,previous?:string){
  const card=q.teaching?.card,track=q.paper?.track
  if(!card||!track||line<firstReveal||q.id[1]!==String(track))throw Error('重新加载本题后再试。')
  if(day!==localDay(Date.now()))throw Error('日期已变化，请重新打开本题。')
  return db.transaction('rw',db.runs,db.profiles,db.notes,async()=>{
    checkHolds([{qid:q.id}],limitsOf(await db.restrictionKey()))
    const key=keyOf(track,'question',q.id)
    const n=await db.notes.get(key)??{key,id:q.id,track,kind:'question' as const,updated:0,step:undefined}
    if(n.step?.stamp!==card.stamp&&n.step?.stamp!==previous)throw Error('另一页的练习版本已变化，请刷新后再试。')
    const updated=addDecision(n.step,card.stamp,day,line)
    if(updated!==n.step)await db.notes.put({...n,step:updated,updated:Date.now()})
    return updated
  })
}
export function forgetStep(db:RoomDB,q:Question,expected:Trail){
  const track=q.paper?.track
  if(!track)throw Error('请核对原卷编号')
  return db.transaction('rw',db.notes,async()=>{
    const key=keyOf(track,'question',q.id)
    const n=await db.notes.get(key)
    if(!n)return
    if(!sameTrail(n.step,expected))throw Error('首答已变动，请核对后再清除')
    delete n.step
    if(Object.keys(n).every(k=>['key','kind','track','id','updated'].includes(k)))await db.notes.delete(key)
    else await db.notes.put({...n,updated:Date.now()})
  })
}
