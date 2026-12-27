import {Link,useLocation} from 'react-router-dom'
import {principle} from '../core/principles'
import type {Topic} from '../core/model'
import {Rich} from './Math'
import {OriginalEntry} from './OriginalPages'

export function FormulaConditions({topic,selfTest=false}:{topic:Topic,selfTest?:boolean}){
  const p=principle(topic.id),{state}=useLocation()
  return <div className="formula-condition">
    <strong>{p.kind}与适用条件</strong>
    {p.body.map((s,i)=><p key={i}><Rich s={s}/></p>)}
    <p><b>用法</b><Rich s={topic.guide}/></p>
    <p className="amber"><b>易错点</b><Rich s={topic.trap}/></p>
    <p className="boundary"><b>辨误</b><Rich s={p.boundary}/></p>
    {!selfTest&&<div className="actions formula-more">
      <Link className="text-link accent" state={state} to={'/topic/'+topic.id+'?section=example'}>例题解析</Link>
      <OriginalEntry id={topic.id} compact/>
    </div>}
  </div>
}
