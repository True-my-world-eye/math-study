import {useState,useEffect,useRef} from 'react'
import {Link} from 'react-router-dom'
import {BookOpen,Lightbulb,RotateCcw,Check} from 'lucide-react'
import {useRoom} from './Room'
import {MathTex,Rich} from './Math'
import {gaps} from '../core/history'
import {rateFormula,ratingKey} from '../core/formula-rating'
import type {Topic} from '../core/model'
import {db} from '../core/store'

export function FormulaFace({v,expected,next,lock}:{v:Topic,expected:string,next?:(ok:boolean)=>void,lock?:(value:boolean)=>void}){
  const {t,note,report}=useRoom()
  const [open,show]=useState(false)
  const [busy,setBusy]=useState(false)
  const working=useRef(false)
  const n=note('formula',v.id),level=n?.level??0
  const done=ratingKey(n)!==expected
  const revealed=done||open
  const answer=async(ok:boolean)=>{
    if(!revealed||done||working.current)return
    working.current=true;lock?.(true);setBusy(true)
    try{
      await rateFormula(db,t,v.id,expected,ok)
      next?.(ok)
    }catch(e){report(e)}
    finally{setBusy(false);working.current=false;lock?.(false)}
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(done||e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||(e.target as HTMLElement)?.closest('input,select,textarea,button,a'))return
      if(e.code==='Space'&&!revealed){e.preventDefault();show(true)}
      if(revealed&&(e.key==='1'||e.key==='2'))void answer(e.key==='2')
    }
    document.addEventListener('keydown',key)
    return ()=>document.removeEventListener('keydown',key)
  })
  return <>
      <div className="flash-face"><Lightbulb/><h2>{v.title}</h2><p className="sub">写出核心公式，说明适用条件。</p></div>
      {!revealed?<div className="flash-btns"><button className="btn primary large" onClick={e=>{e.currentTarget.blur();show(true)}}>显示公式</button></div>:<>
        <div className="formula-print"><MathTex block s={v.formula}/></div>
        <div className="formula-condition"><p><Rich s={v.guide}/></p><p className="amber"><Rich s={v.trap}/></p></div>
        {done?<div className="flash-btns" role="status">{next?
          <button className="btn" onClick={()=>next(!!n?.level)}>本张已更新，继续下一张</button>:
          <p className="mint">评价已保存</p>}</div>:
        <div className="flash-btns">
          <button className="btn large" disabled={busy} onClick={()=>void answer(false)}><RotateCcw/>忘记了 · 10 分钟</button>
          <button className="btn primary large" disabled={busy} onClick={()=>void answer(true)}><Check/>记得 · {gaps[Math.min(5,level)]} 天</button>
        </div>}
        <Link className="text-link" to={'/topic/'+v.id}><BookOpen/>查看讲义</Link>
      </>}
      {!done&&<p className="flash-tips">空格显示公式，按 1 或 2 评价</p>}
  </>
}
