import compiled from '../../.generated/insights.json'
import type { Insight,Topic } from './model'
import {readingOf,classroomLink,quizLink} from './classroom'
import {probeText} from './teaching'
import {match,topicText} from './library'
import {directTerms,readingHit} from './term-search'

const details:Record<string,Insight>=compiled
export const insightOf=(id:string):Insight|undefined=>details[id]
export const insightText=(x:Insight)=>[x.title,...x.body,x.question,x.answer].join(' ')
export const insightLink=(id:string)=>'/topic/'+id+'?section=why'
export function readingPath(t:Topic,query:string){
  const ordinary='/topic/'+t.id
  const direct=directTerms(query).find(v=>v.topic.id===t.id)
  if(direct)return readingHit(direct)
  if(!query||match(topicText(t),query))return ordinary
  const reading=readingOf(t.id)
  const head=t.title+' '+t.aliases+' '
  if(reading){
    if(match(head+[reading.title,...reading.body].join(' '),query))return classroomLink(t.id)
    if(match(head+probeText(reading),query))return quizLink(t.id)
    if(reading.alternate&&match(head+probeText(reading.alternate),query))return quizLink(t.id,true)
  }
  const x=insightOf(t.id)
  return x&&match(t.title+' '+t.aliases+' '+insightText(x),query)?insightLink(t.id):undefined
}
