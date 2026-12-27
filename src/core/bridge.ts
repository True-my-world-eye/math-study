import content from '../../.generated/foundations.json'
import {foundations,foundationGroups,type Foundation} from './foundations'
import {probeText} from './teaching'

const lessons:Record<string,Foundation>=content
export const bridgeList=foundations.map(([id,title,k],i)=>{
  const item=lessons[id]
  return {id,title,category:foundationGroups[k],number:i+1,...item}
})
export type Bridge=typeof bridgeList[number]
export const bridgeById=new Map(bridgeList.map(r=>[r.id,r]))
export const bridgeText=(r:Bridge)=>[r.title,r.category,r.intro,r.guide,r.formula,...r.body,r.trap,r.example,
  ...r.steps.flatMap(v=>[v.title,v.body]),probeText(r)].join(' ')
