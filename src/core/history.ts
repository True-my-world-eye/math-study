import type {Trail} from './correction-model'
import type {MixPreset} from './custom'
import type {Preset} from './blueprint'
import type {Run,Item} from './run'
import {complete,scored} from './run'
import type {Question,Track} from './model'
export type Resource='repair'|'foundation'|'check'|'topic'|'formula'|'question'|'page'|'lab'|'drill'|'workbook'
// -1 records an explanation viewed before answering. Other values are stable choice indices.
export type CheckLane='basic'|'variant'
export type CheckDay={day:string,basic?:number,variant?:number}
export type CheckRevision={stamp:string,days:CheckDay[]}
export type CheckLog=CheckRevision&{archive?:CheckRevision[]}
export type SingleAnswer={response:string,flag:boolean,paperWork:boolean}
export type ChangeLog={stamp:string,days:{day:string,line:number,text?:string}[]}
export type ChangeDraft={stamp:string,day:string,text:string,token:string}
export type PastChange=ChangeLog|ChangeDraft
export type Note={
  // Derived in overview from the separate handwriting index, never exported.
  inkAt?:number
  personal?:import('./personal').Personal
  change?:ChangeLog,changeDraft?:ChangeDraft,changeArchive?:PastChange[],
  key:string,track:Track,kind:Resource,id:string,updated:number,
  step?:Trail,trail?:Trail,checks?:CheckLog,revision?:string,pending?:SingleAnswer&{time:number},
  star?:boolean,text?:string,read?:boolean,seen?:number,level?:number,due?:number,cleared?:number
}
export type DayLesson={day:string,id:string,topic:string,lane:CheckLane,run?:string}
export type Profile={
  today?:DayLesson,
  course?:{at:string,end?:true},
  track:Track,updated:number,reserved:number[],tray:string[],bookPages:Record<string,number>,
  dailySize:number,includeAnnual:boolean,
  presets?:Preset[],
  mixes?:MixPreset[],
  draft?:{title:string,minutes:number,weights:Record<string,number>}
}
export const freshProfile=(track:Track):Profile=>({track,updated:0,reserved:[],tray:[],bookPages:{},dailySize:10,includeAnnual:true})
export const keyOf=(track:Track,kind:Resource,id:string)=>[track,kind,id].join(':')
export const keyTitle={repair:'找错训练',foundation:'预备课',check:'概念辨析',topic:'考点',formula:'公式',question:'试题',page:'书页',lab:'实验',drill:'660 题',workbook:'1000 题'}
export const draftTime=(n?:Note)=>Math.max(n?.pending?.time??0,n?.inkAt??0)
export const DAY=86400000
export const gaps=[1,3,7,14,30,60]
export type Trial={i:Item,r:Run,index:number,time:number}
export type Review={id:string,latest:Trial,history:Trial[],wrong:number,marked:number,trigger?:Trial,streak:number,reviewAt:number,active:boolean}
export function historyOf(runs:Run[],notes:Note[]){
  const byQ=new Map<string,Trial[]>(),marks=new Map(notes.map(n=>[n.key,n]))
  const recent=runs.slice().sort((a,b)=>b.updated-a.updated)
  const trials:Trial[]=[]
  for(const r of recent)r.items.forEach((i,index)=>{
    if(!scored(i))return
    const time=i.gradedAt??r.finished??r.updated
    const row={i,r,index,time}
    if(!byQ.has(i.qid))byQ.set(i.qid,[])
    byQ.get(i.qid)!.push(row)
    trials.push(row)
  })
  const reviews=new Map<string,Review>()
  for(const [id,history] of byQ){
    history.sort((a,b)=>b.time-a.time)
    const latest=history[0]
    const wrong=history.filter(x=>!complete(x.i)).length
    const marked=history.filter(x=>x.i.flag).length
    // A late flag restarts recall without moving the original attempt or its score.
    let trigger:Trial|undefined,missedAt=-1
    for(const t of history){
      if(complete(t.i)&&!t.i.flag)continue
      const when=Math.max(t.time,t.i.flaggedAt??0)
      if(when>missedAt){missedAt=when;trigger=t}
    }
    const streakDays=new Set(history.filter(t=>t.time>missedAt&&complete(t.i)&&!t.i.flag).map(t=>localDay(t.time)))
    if(trigger)streakDays.delete(localDay(missedAt))
    const streak=streakDays.size
    const cleared=marks.get(keyOf(latest.r.track,'question',id))?.cleared||-1
    const active=!!trigger&&streak<3&&cleared<missedAt
    const reviewAt=Math.max(latest.time,missedAt)+DAY*gaps[Math.min(streak,gaps.length-1)]
    reviews.set(id,{id,latest,history,wrong,marked,trigger,streak,active,reviewAt})
  }
  const mistakes=[...reviews.values()].filter(v=>v.active).sort((a,b)=>a.reviewAt-b.reviewAt)
  return {reviews,marks,trials:trials.sort((a,b)=>b.time-a.time),recent,mistakes,used:new Set(byQ.keys())}
}
export type History=ReturnType<typeof historyOf>
export function localDay(n:number){
  const d=new Date(n)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function showDate(n:number,full=false){
  const d=new Date(n)
  return (full?d.getFullYear()+' 年 ':'')+(d.getMonth()+1)+' 月 '+d.getDate()+' 日'
}
export function showTime(n:number){
  const d=new Date(n)
  return showDate(n)+' '+[d.getHours(),d.getMinutes()].map(a=>String(a).padStart(2,'0')).join(':')
}
export const ratio=(n:number,d:number)=>d?Math.round(100*n/d)+'%':'—'
export function statistics(trials:Trial[],questions:Map<string,Question>){
  const rows=new Map<string,{chapter:string,attempts:number,correct:number,score:number,points:number}>()
  for(const {i} of trials){
    const q=questions.get(i.qid)
    if(!q)continue
    const c=q.chapter,r=rows.get(c)??{chapter:c,attempts:0,correct:0,score:0,points:0}
    r.attempts++
    r.correct+=Number(complete(i))
    r.score+=i.earned??0
    r.points+=i.points
    rows.set(c,r)
  }
  return [...rows.values()].sort((a,b)=>a.score/a.points-b.score/b.points||b.attempts-a.attempts)
}
