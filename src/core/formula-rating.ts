import {DAY,gaps,type Note} from './history'
import {topicIndex} from './library'
import type {RoomDB} from './store'
import type {Track} from './model'

type FormulaState=Pick<Note,'due'|'level'>
export const ratingKey=(n?:FormulaState)=>(n?.due??0)+'/'+(n?.level??0)
export function rateFormula(db:RoomDB,t:Track,id:string,expected:string,known:boolean,now=Date.now()){
  if(!topicIndex.get(id)?.scope.includes(String(t)))throw Error('请切换到本考点对应的卷种')
  return db.setNote(t,'formula',id,n=>{
    if(ratingKey(n)!==expected)throw Error('另一页已更新这张公式卡，请核对最新复习时间。')
    const level=known?Math.min(gaps.length,(n.level??0)+1):0
    n.level=level
    n.due=now+(known?gaps[level-1]*DAY:600000)
  })
}
