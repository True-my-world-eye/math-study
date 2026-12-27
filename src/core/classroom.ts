import earlier from '../../content/checks-3.1.json'
import pages from '../../.generated/classroom.json'
import type {Reading} from './teaching'

const catalog:Record<string,Reading>=pages
export function readingOf(id:string):Reading|undefined{
  return Object.hasOwn(catalog,id)?catalog[id]:undefined
}
export function readingAt(id:string,stamp:string){
  const current=readingOf(id)
  if(!current||current.stamp===stamp)return current
  const row=Object.hasOwn(earlier,id)?earlier[id as keyof typeof earlier]:undefined
  if(row?.stamp===stamp)return {...current,...row} as Reading
}
export const classroomLink=(id:string)=>'/topic/'+id+'?section=concept'
export const quizLink=(id:string,variant=false)=>'/topic/'+id+'?section=check'+(variant?'&version=variant':'')
export const checksUrl=(id?:string)=>'/study/checks'+(id?'?topic='+id:'')
