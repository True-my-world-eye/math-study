import {useAgenda} from './use-agenda'

export default function AgendaCount(){
  const n=useAgenda(false).due.length
  return n>0?<span className="counter" aria-label={n+' 项到期'}>{n}</span>:null
}
