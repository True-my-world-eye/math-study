import {futureDay,lastDays,validDay} from './checks'
import type {Trail} from './correction-model'
import {gaps,localDay} from './history'

export const firstHint=-2,firstReveal=-1
export function addDecision(old:Trail|undefined,stamp:string,day:string,line:number):Trail{
  if(!validDay(day)||!Number.isInteger(line)||line<firstHint||line>2)throw Error('请重新打开本题后再选')
  const current=old?.stamp===stamp?old:undefined
  if(current?.days.some(d=>d.day===day))return current
  return {stamp,days:[{day,line},...current?.days??[]].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,lastDays)}
}
export function decisionProgress(c:{stamp:string,at:number},trail?:Trail,day=localDay(Date.now())){
  const fresh=trail?.stamp===c.stamp
  const days=fresh?trail.days:[]
  const latest=days[0],today=days.find(v=>v.day===day)
  let streak=0
  for(const d of days){if(d.line!==c.at)break;streak++}
  const gap=gaps[Math.max(0,Math.min(streak-1,gaps.length-1))]
  const next=latest?futureDay(latest.day,gap):undefined
  const due=!!next&&next<=day
  const pending=!!latest&&!streak
  return {days,latest,today,next,streak,due,pending,revised:!!trail&&!fresh}
}

export function sameTrail(a:Trail|undefined,b:Trail){
  return !!a&&a.stamp===b.stamp&&a.days.length===b.days.length&&
    a.days.every((d,i)=>b.days[i].line===d.line&&b.days[i].day===d.day)
}
