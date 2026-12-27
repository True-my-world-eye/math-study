import {Link} from 'react-router-dom'
import {ArrowUpRight,Columns2} from 'lucide-react'
import {canCompare,comparisonLink,recall,extended} from '../core/atlas'
import type {Question} from '../core/model'
import {Rich} from './Math'
import {useRoom} from './Room'

export function useReviewLimits(){
  const {limits,loading}=useRoom()
  return loading?undefined:limits
}

export function CompareLinks({q}:{q:Question}){
  const {data}=useRoom()
  const limits=useReviewLimits()
  if(!limits)return null
  const pairs=q.teaching?.comparisons?.filter(c=>canCompare(c,data,limits))
  return pairs?.length?<div className="compare-link">
    <h4><Columns2/> 对照另一道题</h4>
    {pairs.map(c=><Link key={c.id} to={comparisonLink(c.id)+'?from='+q.id}><span><Rich s={c.title}/>{recall(c)&&<small> · 含回忆版</small>}{extended(c)&&<small> · 拓展</small>}</span><ArrowUpRight/></Link>)}
  </div>:null
}
