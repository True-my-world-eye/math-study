import {Link,useLocation} from 'react-router-dom'
import {ArrowRight,FlaskConical} from 'lucide-react'
import {useRoom} from './Room'
import {inLabs} from '../labs/catalog'
import type {Replay} from '../core/model'

export function ReplayLink({id,config,walk=false}:{id:string,config:Replay,walk?:boolean}){
  const {t}=useRoom()
  const {pathname}=useLocation()
  const lab=inLabs(t).find(l=>l.id===config.lab)
  if(!lab)return null
  return <Link className="replay-link" to={'/lab/'+lab.id+(walk?'?walk=':'?example=')+id}
    state={pathname.startsWith('/run/')?{returnTo:pathname.slice(5)}:undefined}>
    <FlaskConical/><span>{walk?'带入例题':'带入本题'} · {lab.title}</span><ArrowRight/>
  </Link>
}
