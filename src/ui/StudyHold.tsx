import {Link} from 'react-router-dom'
import {LockKeyhole} from 'lucide-react'
import {useRoom} from './Room'
import {Empty} from './Kit'
import {names} from '../core/model'
import type {Hold} from '../core/protection'

export function HoldLink({hold}:{hold:Hold}){
  const {t,switchTrack}=useRoom()
  const dest=hold.reason==='exam'?'/run/'+hold.run:'/paper/'+hold.year
  const label=hold.reason==='exam'?'继续作答':'管理保留卷'
  return t===hold.track?<Link to={dest} className="btn">{label}</Link>:
    <button className="btn" onClick={()=>switchTrack(hold.track,dest)}>切换到{names[hold.track]}{label}</button>
}
export function StudyHold({hold}:{hold:Hold}){
  const name=names[hold.track]
  return <div className="surface study-hold"><Empty title="这道题暂时无法研读" icon={<LockKeyhole/>}>
    <p>{hold.reason==='exam'?'有同题正在'+name+'试卷中作答，交卷后即可查看。':
      '这道题也出现在已保留的 '+hold.year+' 年'+name+'卷。解除保留后即可查看。'}已有的作答与笔记会保留。</p>
    <div className="actions"><HoldLink hold={hold}/><Link className="btn" to="/practice">练其他题</Link></div>
  </Empty></div>
}
