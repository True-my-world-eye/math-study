import {localDay,keyOf,gaps,type CheckLane,type CheckLog,type CheckDay,type History} from './history'
import {readingOf} from './classroom'
import {topicIds,topicIndex,type Data} from './library'
import {hasHidden,isHidden} from './select'
import type {Probe,Reading} from './teaching'
import type {Track,Topic} from './model'
import type {RoomDB} from './store'

export const checkLanes=['basic','variant'] as const
export const laneName={basic:'辨析',variant:'变式'} as const
export const lastDays=60
export const probeFor=(r:Reading,lane:CheckLane):Probe=>lane==='basic'?r:r.alternate!
export const validDay=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>'1969-12-31'&&s<'9999-01-01'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)
function dayNumber(day:string){return Math.floor(Date.parse(day)/86400000)}
export function futureDay(day:string,add:number){return new Date((dayNumber(day)+add)*86400000).toISOString().slice(0,10)}
export const calendarLabel=(day:string)=>Number(day.slice(5,7))+' 月 '+Number(day.slice(8,10))+' 日'
// A daily permutation keeps letter positions from becoming a cue. Only canonical indices are stored.
export function optionOrder(stamp:string,lane:CheckLane,day:string){
  const seed=parseInt(stamp.slice(0,8),16)
  const shift=(seed+dayNumber(day)+(lane==='basic'?0:1))%3
  const base=seed%2?[2,1,0]:[0,1,2]
  return base.slice(shift).concat(base.slice(0,shift))
}
export function addCheck(log:CheckLog|undefined,stamp:string,lane:CheckLane,value:number,day:string):CheckLog{
  if(!checkLanes.includes(lane)||!validDay(day)||!Number.isInteger(value)||value< -1||value>2)
    throw Error('请重新打开概念题后再选一次')
  const days=log?.stamp===stamp?log.days:[]
  const existing=days.find(d=>d.day===day)
  if(log&&existing?.[lane]!==undefined)return log
  // Dates, rather than a rolling 24 h, define a practice day. Persist the local date when
  // the answer was given so a time zone change does not merge two old days on import.
  const record:CheckDay={...existing,day,[lane]:value}
  const active=[record,...days.filter(d=>d.day!==day)].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,lastDays)
  // An index only identifies a choice in one version. Retain the old answers
  // separately and keep the entire group within the existing history limit.
  const prior=log&&log.stamp!==stamp?[{stamp:log.stamp,days:log.days}]:[]
  let room=lastDays-active.length
  const archive=[...prior,...log?.archive??[]].filter(r=>r.stamp!==stamp).flatMap(r=>{
    const take=r.days.slice(0,room)
    room-=take.length
    return take.length?[{stamp:r.stamp,days:take}]:[]
  })
  return {stamp,days:active,...archive.length?{archive}:{}}
}
export function recordCheck(db:RoomDB,track:Track,id:string,lane:CheckLane,value:number,day:string,expected?:string){
  const reading=readingOf(id)
  if(!reading?.alternate||!topicIndex.get(id)?.scope.includes(String(track)))throw Error('这组概念题不在当前卷种范围内')
  return db.setNote(track,'check',id,n=>{
    if(n.checks?.stamp!==reading.stamp&&n.checks?.stamp!==expected)throw Error('概念题版本已更换，请刷新页面')
    n.checks=addCheck(n.checks,reading.stamp,lane,value,day)
  })
}
export async function forgetChecks(db:RoomDB,track:Track,id:string,expected:CheckLog){
  return db.transaction('rw',db.notes,async()=>{
    const key=keyOf(track,'check',id)
    const n=await db.notes.get(key)
    if(!n)return
    if(n.checks?.stamp!==expected.stamp||JSON.stringify(n.checks.archive)!==JSON.stringify(expected.archive)||n.checks.days.length!==expected.days.length||n.checks.days.some((d,i)=>{
      const v=expected.days[i]
      return v.day!==d.day||v.basic!==d.basic||v.variant!==d.variant
    }))throw Error('另一个页面更新了记录，请重新确认要清除的内容')
    await db.notes.delete(key)
  })
}
export function checked(r:Reading,lane:CheckLane,value:number|undefined){
  if(value===undefined)return 'blank'
  return value===-1?'read':probeFor(r,lane).choices[value]?.correct?'ok':'miss'
}
export function checkProgress(r:Reading,log?:CheckLog,today=localDay(Date.now())){
  const fresh=log?.stamp===r.stamp,days=fresh?log.days:[]
  const latest=days[0]
  // Count at most one success per day. A second version cannot erase a misconception
  // from earlier today. Longer intervals require independent successes in both versions.
  const successful=new Set<CheckLane>()
  let streak=0,miss:CheckLane|undefined
  for(const day of days){
    const failed=checkLanes.find(lane=>day[lane]!==undefined&&checked(r,lane,day[lane])!=='ok')
    if(failed){
      if(streak===0)miss=failed
      break
    }
    for(const lane of checkLanes)if(day[lane]!==undefined)successful.add(lane)
    streak++
  }
  const both=successful.size===2
  const step=both?Math.min(Math.max(streak-1,0),gaps.length-1):0
  const next=latest?futureDay(latest.day,gaps[step]):undefined
  const due=!!next&&next<=today
  const tried=latest?.day===today?latest:undefined
  const pending=!!latest&&!streak
  const passed=streak>=2&&both
  const basic=days.find(d=>d.basic!==undefined)?.day
  const variant=days.find(d=>d.variant!==undefined)?.day
  const suggest:CheckLane=!basic?'basic':!variant?'variant':basic<variant?'basic':basic>variant?'variant':miss??'variant'
  return {days,latest,miss,streak,passed,next,due,tried,pending,suggest,revised:!!log&&!fresh}
}
export type CheckProgress=ReturnType<typeof checkProgress>
export type CheckRow={
  topic:Topic,reading:Reading,log?:CheckLog,progress:CheckProgress,errors:string[],seen:boolean,read:boolean,star:boolean
}
export function checkRows(data:Data,h:History,now=Date.now()){
  const today=localDay(now),index=new Map<string,string[]>()
  for(const v of h.mistakes){
    const r=v.trigger?.r
    if(!r||r.track!==data.track||r.state!=='done'||data.holds.has(v.id)||isHidden(v.id,data.reserved)||hasHidden(r,data.reserved))continue
    const q=data.byId.get(v.id)
    if(!q||q.paper?.outside||q.paper?.debated)continue
    for(const id of new Set(topicIds(q))){
      if(!index.has(id))index.set(id,[])
      index.get(id)!.push(v.id)
    }
  }
  const items:CheckRow[]=[]
  for(const topic of data.topics){
    const {id}=topic,reading=readingOf(id)
    if(!reading?.alternate)continue
    const log=h.marks.get(keyOf(data.track,'check',id))?.checks
    const note=h.marks.get(keyOf(data.track,'topic',id))
    items.push({topic,reading,log,progress:checkProgress(reading,log,today),errors:index.get(id)??[],
      seen:!!note?.seen,read:!!note?.read,star:!!note?.star})
  }
  return items
}
export const checkTabs=[['all','全部'],['due','到期复习'],['miss','需回看'],['errors','关联错题'],['new','未测'],['past','已测']] as const
export type CheckTab=typeof checkTabs[number][0]
export function eligible(row:CheckRow,mode:CheckTab){
  const p=row.progress
  return mode==='all'||mode==='due'&&p.due||mode==='miss'&&p.pending||mode==='errors'&&!!row.errors.length||
    mode==='new'&&!p.latest||mode==='past'&&!!p.latest
}
export function priority({progress:p,errors,star,read,seen}:CheckRow){
  if(p.due)return p.pending?0:1
  if(!p.latest)return errors.length?2:star||read?3:seen?4:5
  if(!p.tried)return p.pending?6:7
  return p.tried[p.suggest]===undefined?8:9
}
export function orderedChecks(rows:CheckRow[]){
  return rows.slice().sort((a,b)=>priority(a)-priority(b)||
    (a.progress.next??'').localeCompare(b.progress.next??'')||b.errors.length-a.errors.length)
}
export function checkLabel({progress:p,errors,seen,read}:CheckRow){
  if(!p.latest)return p.revised?'题目已更新':errors.length?'错题关联':read?'读过未测':seen?'浏览过':'未测'
  if(p.pending)return '需回看'
  if(p.due)return '到期复习'
  return p.passed?'跨日通过':'待巩固'
}
