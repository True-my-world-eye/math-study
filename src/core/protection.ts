import editions from '../../.generated/edition-groups.json'
import {practiceMode,type Run} from './run'
import {questionYear} from './select'
import type {Profile} from './history'
import type {Question,Track} from './model'
import type {Data} from './library'

const groups=new Map<string,string[]>()
for(const row of editions)for(const id of row)groups.set(id,row)

type Preferences=Pick<Profile,'track'|'reserved'>
type Assessment=Pick<Run,'mode'|'state'|'items'|'id'|'track'>
type Reserved={reason:'reserved',track:Track,year:number}
type InExam={reason:'exam',track:Track,run:string}
export type Hold=Reserved|InExam
// A stable, answer-free key for the React view. A keystroke during an exam
// must not rebuild the search index or reset a different tab's exercise.
export function snapshot(profiles:Preferences[],runs:Assessment[]){
  return {
    reserved:profiles.flatMap(p=>p.reserved.map(y=>'p'+p.track+'-'+y)),
    active:runs.filter(r=>r.state==='active'&&!practiceMode(r.mode)).map(r=>({track:r.track,run:r.id,ids:r.items.map(i=>i.qid)}))
  }
}
export function limitsOf(s:ReturnType<typeof snapshot>){
  const exams=new Map<string,InExam>()
  for(const {track,run,ids} of s.active)for(const id of ids)exams.set(id,{reason:'exam',track,run})
  return {reserved:new Set(s.reserved),exams}
}
export type Limits=ReturnType<typeof limitsOf>
export const reviewLimits=(profiles:Preferences[],active:Assessment[])=>limitsOf(snapshot(profiles,active))

// Also guard when the original scan is cached but the new solution is absent.
// Check reservations first so that an old assessment cannot unseal another paper.
export function holdFor(id:string,limits:Limits,twins?:string[]):Hold|undefined{
  if(!limits.reserved.size&&!limits.exams.size)return
  const ids=groups.get(id)??[id,...twins??[]]
  if(limits.reserved.size)for(const key of ids){
    if(limits.reserved.has(key.slice(0,7))&&questionYear(key))return {reason:'reserved',track:Number(key[1]) as Track,year:questionYear(key)}
  }
  if(limits.exams.size)for(const key of ids){
    const exam=limits.exams.get(key)
    if(exam)return exam
  }
}
export function allowed(ids:string[],data:Pick<Data,'reserved'>,limits:Limits){
  return ids.every(id=>!data.reserved.includes(questionYear(id))&&!holdFor(id,limits))
}
export const accessible=(q:Question,limits:Limits)=>!holdFor(q.id,limits,q.teaching?.twins)
export function checkHolds(entries:{qid:string}[],limits:Limits){
  for(const {qid} of entries){
    const hold=holdFor(qid,limits)
    if(hold)throw Error(hold.reason==='reserved'?'含有保留卷中的题目，请先检查三卷的保留年份。':'含有正在作答的试题，请先完成交卷。')
  }
}
export function firstHold(items:{qid:string}[],data:Data,blank=false){
  let exam:InExam|undefined
  for(const {qid} of items){
    const hold=data.holds.get(qid)
    if(hold?.reason==='reserved')return hold
    if(hold&&!blank)exam??=hold
  }
  return exam
}
// Keep raw IDs and marks intact for timeouts, grading and blank answer sheets.
// Only the lists used for learning, previews and new draws are filtered.
export function studyView(data:Data,limits:Limits):Data{
  if(!limits.reserved.size&&!limits.exams.size)return data
  const holds=new Map<string,Hold>()
  for(const q of data.byId.values()){
    const hold=holdFor(q.id,limits,q.teaching?.twins)
    if(hold)holds.set(q.id,hold)
  }
  if(!holds.size)return data
  const free=(q:Question)=>!holds.has(q.id)
  return {...data,holds,available:data.available.filter(free),bank:data.bank.filter(free)}
}
