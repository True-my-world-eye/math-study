import type {ReactNode} from 'react'
import {principle} from '../core/principles'
import {Rich} from './Math'
import {OriginalEntry} from './OriginalPages'
import '../styles/principle.css'

export function PrincipleSection({id,brief=false,book=false,bookPage,onClose,children}:{
  id:string,brief?:boolean,book?:boolean,bookPage?:number,onClose?:()=>void,children?:ReactNode
}){
  const p=principle(id)
  return <section className={'principle '+(brief?'concept-brief':'concept')} aria-label="知识讲解">
    <div className="principle-head">
      <h2>{p.kind}<small>站内讲义</small></h2>
      <OriginalEntry key={id+(book?'-book'+(bookPage??''):'')} id={id} initial={book} initialPage={bookPage} onClose={book?onClose:undefined}/>
    </div>
    {!brief&&p.lead&&<p className="principle-lead"><Rich s={p.lead}/></p>}
    <div className="principle-text">
      {p.body.map((s,i)=><p key={i}><Rich s={s}/></p>)}
    </div>
    {!brief&&<div className="principle-purpose"><span>用途</span><p><Rich s={p.purpose}/></p></div>}
    {children}
  </section>
}
