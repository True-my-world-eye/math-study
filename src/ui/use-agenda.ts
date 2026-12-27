import {useEffect,useMemo,useReducer} from 'react'
import {useRoom} from './Room'
import {useStudyDate} from './study-date'
import {midnight,schedule} from '../core/agenda'
import {futureDay} from '../core/checks'

export function useAgenda(withNew=true){
  const {data,h,limits,p}=useRoom()
  const day=useStudyDate()
  const [tick,update]=useReducer((v:number)=>v+1,0)
  const s=useMemo(()=>schedule(data,h,limits,p.includeAnnual,Date.now(),withNew),
    [data,h,limits,p.includeAnnual,withNew,day,tick])
  useEffect(()=>{
    const next=s.planned.find(v=>!v.due)?.at??Infinity
    const when=Math.min(next,midnight(futureDay(s.today,1)))
    const timer=window.setTimeout(update,Math.max(20,when-Date.now()+20))
    const wake=()=>update()
    window.addEventListener('focus',wake)
    document.addEventListener('visibilitychange',wake)
    return ()=>{
      clearTimeout(timer)
      window.removeEventListener('focus',wake)
      document.removeEventListener('visibilitychange',wake)
    }
  },[s])
  return s
}
