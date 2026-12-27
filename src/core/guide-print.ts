import type {Question} from './model'
import {allowed,reviewable,type Limits} from './atlas'
import type {Data} from './library'

export const guidePrintPath=(questions:Question[])=>'/print/guides/'+questions.map(q=>q.id).join(',')
export const guideLayouts=[['lesson','带讲解'],['blank','只打题面'],['both','先练后查'],['steps','关键一步'],['changes','真题变式']] as const
export type GuideLayout=typeof guideLayouts[number][0]

export function hasLayout(rows:Question[],mode:GuideLayout){
  if(mode==='changes')return rows.every(q=>q.teaching?.transfer)
  if(mode==='steps')return rows.every(q=>q.teaching?.card)
  return true
}

export function printSelection(param:string,data:Data,limits:Limits){
  const ids=param.split(',')
  if(!ids.length||ids.length>data.annual.length||new Set(ids).size!==ids.length)return
  if(!ids.every(id=>/^p[123]-\d{4}-\d{2}$/.test(id)&&Number(id[1])===data.track))return
  if(!allowed(ids,data,limits))return
  const rows:Question[]=[]
  for(const id of ids){
    const q=data.byId.get(id)
    if(!q?.teaching?.stem||!reviewable(q,data,limits))return
    rows.push(q)
  }
  return rows
}
