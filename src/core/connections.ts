import raw from '../../.generated/connections.json'
import type {Connection} from './teaching'
import type {Data} from './library'
import {hasTopic,titleOf} from './library'
import {keyOf,localDay,type History} from './history'
import {checkProgress} from './checks'
import {classroomLink,readingOf} from './classroom'
import {foundationTitles,foundationUrl} from './foundations'
import {reviewable,type Limits} from './atlas'

const all:Record<string,Connection[]>=raw
export const sourceName=(id:string)=>foundationTitles.get(id)??titleOf(id)
export const readSource=(id:string)=>foundationTitles.has(id)?foundationUrl(id):classroomLink(id)
export const sources=(id:string):Connection[]=>Object.hasOwn(all,id)?all[id]:[]
export function destinations(d:Data,id:string){
  return d.topics.filter(v=>sources(v.id).some(c=>c.from===id))
}
export function statusOf(data:Data,h:History,id:string,day=localDay(Date.now())){
  const get=(kind:'topic'|'foundation'|'check')=>h.marks.get(keyOf(data.track,kind,id))
  if(foundationTitles.has(id))return get('foundation')?.read?'读过预备课':'预备课'
  const r=readingOf(id)
  if(!r)return ''
  const state=checkProgress(r,get('check')?.checks,day)
  return state.pending?'辨析需回看':state.due?'辨析已到期':state.passed?'辨析跨日通过':
    state.latest?'辨析已答对':get('topic')?.read?'已读未测':'辨析未测'
}
// Links can be reopened after changing tracks or after a paper is reserved.
// Keep only the connected prefix and check the paper independently.
export function resolveMap(data:Data,limits:Limits,params:URLSearchParams){
  const id=params.get('goal')??''
  const selected=data.topicsMap.get(id)
  if(id&&!selected)return
  const chapter=data.chapters.find(c=>c.id===params.get('chapter'))
  const goal=selected??(chapter?data.topics.find(t=>t.chapter===chapter.id):undefined)??
    data.topicsMap.get(['eigen','equivalent','marginal-density'][data.track-1])??data.topics[0]
  if(!goal)return
  const path=[goal]
  const seen=new Set<string>([goal.id])
  const via=params.get('via')??''
  if(via&&via.length<900){
    for(const key of via.split('.')){
      const next=data.topicsMap.get(key)
      if(!next||seen.has(key)||!sources(path.at(-1)!.id).some(c=>c.from===key))break
      path.push(next)
      seen.add(key)
    }
  }
  const current=path.at(-1)!
  const incoming=sources(current.id)
  if(!incoming.length)return
  const pick=incoming.find(c=>c.from===params.get('pick'))??incoming[0]
  const q=data.byId.get(params.get('paper')??'')
  const paper=q&&hasTopic(q,goal.id)&&!q.paper?.outside&&!data.holds.has(q.id)&&reviewable(q,data,limits)?q:undefined
  return {goal,current,path,trail:path.slice(1).map(v=>v.id),incoming,pick,paper}
}
export type MapView=NonNullable<ReturnType<typeof resolveMap>>
export function upstream(data:Data,id:string){
  const known=new Set<string>()
  function visit(k:string){
    if(known.has(k)||!data.topicsMap.has(k))return
    for(const edge of sources(k))visit(edge.from)
    known.add(k)
  }
  visit(id)
  return [...known]
}

export function trace(goal:string,id:string){
  const queue=[{key:goal,path:[] as string[]}],seen=new Set<string>([goal])
  for(const {key,path} of queue){
    if(id===key)return path
    for(const {from} of sources(key))if(!seen.has(from)){
      queue.push({key:from,path:[...path,from]})
      seen.add(from)
    }
  }
  return []
}
