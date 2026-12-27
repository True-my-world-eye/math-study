import raw from '../../.generated/reference.json'
import type {Sheet,FormulaRow,Track} from './model'
import {inTrack} from './model'
import {topicIndex,match} from './library'
import {functionRows} from './function-search'

export const reference=raw as Sheet[]
const cache=new Map<Track,Sheet[]>()
export function sheetsFor(t:Track){
  if(!cache.has(t)){
    const available=reference.map(s=>({...s,rows:s.rows.filter(r=>inTrack(topicIndex.get(r.topic)!,t))})).filter(s=>s.rows.length>0)
    cache.set(t,available)
  }
  return cache.get(t)!
}
export function rowCaption(r:FormulaRow){
  return [r.label,r.formula,r.condition,topicIndex.get(r.topic)?.title].join(' ')
}
export function formulaTargets(search:string,sheets=reference){
  return functionRows(search).flatMap(([id,n])=>{
    const sheet=sheets.find(s=>s.id===id)
    if(!sheet)return []
    const row=sheet.rows.find(r=>r.id===n)
    if(n&&!row)return []
    return [{sheet,row,path:sheetLink(sheet,row)}]
  })
}
export function matchingRows(sheets:Sheet[],search:string){
  if(!search.trim())return sheets
  const exact=formulaTargets(search,sheets)
  if(exact.length)return exact.map(({sheet,row})=>row?{...sheet,rows:[row]}:sheet)
  return sheets.map(s=>{
    const head=s.title+' '+s.aliases
    if(match(head,search))return s
    return {...s,rows:s.rows.filter(r=>match(rowCaption(r)+' '+head,search))}
  }).filter(t=>t.rows.length)
}
export const sheetLink=(s:Sheet,r?:FormulaRow)=>'/tables/'+s.id+(r?'?row='+r.id:'')
export function tablesOf(t:Track,id:string){
  return sheetsFor(t).flatMap(s=>{
    const r=s.rows.find(a=>a.topic===id)
    return r?[{s,r}]:[]
  })
}
