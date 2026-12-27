import {useState,useRef,useEffect} from 'react'
import {Check,Lightbulb,Shuffle,X} from 'lucide-react'
import {cx,Dialog} from '../ui/Kit'
import {MathTex,Rich} from '../ui/Math'
import {format} from './common'
import {Explanation} from './Output'
import {matches,nextChallenge} from './challenge'
import type {Lab} from './catalog'
export default function Quiz({lab,close}:{lab:Lab,close:()=>void}){
  const [item,choose]=useState(()=>nextChallenge(lab.id))
  const [answers,fill]=useState<string[]>([])
  const [shown,reveal]=useState(false)
  const [locked,keep]=useState<boolean[]>([])
  const [hint,toggle]=useState(false)
  const [round,count]=useState(1)
  const [right,score]=useState(0)
  const [completed,done]=useState(0)
  const form=useRef<HTMLFormElement>(null)
  const flags=item.checks.map(([,v],i)=>matches(answers[i]??'',v))
  function check(){
    if(shown)return
    reveal(true)
    if(locked.length)return
    done(completed+1)
    if(flags.every(Boolean))score(right+1)
  }
  function correct(){
    if(!shown||flags.every(Boolean))return
    keep(flags)
    fill(flags.map((ok,i)=>ok?answers[i]:''))
    toggle(false)
    reveal(false)
  }
  function swap(){
    keep([])
    choose(nextChallenge(lab.id,item))
    count(round+1);fill([]);reveal(false);toggle(false)
  }
  useEffect(()=>{
    if(shown)return
    form.current?.closest('dialog')?.scrollTo(0,0)
    form.current?.querySelector<HTMLElement>('input:not([readonly]),select:not([disabled])')?.focus({preventScroll:true})
  },[round,shown])
  function edit(i:number,s:string){
    const next=[...answers]
    next[i]=s;fill(next)
  }
  return <Dialog title={'临时自测 · '+lab.title} close={close} cls="check-dialog">
    <form ref={form} onSubmit={e=>{e.preventDefault();if(shown)swap();else check()}}>
      <div className="modal-copy stack quiz-body">
        <div className="between wrap">
          <div className="meta">第 {round} 题　·　本轮答对 {right} / {completed}　·　不写入学习记录</div>
          {item.formula&&!shown&&<button type="button" className="text-link" aria-expanded={hint} onClick={()=>toggle(!hint)}><Lightbulb/>{hint?'收起提示':'提示公式'}</button>}
        </div>
        {locked.length>0&&<p className="meta mint">订正中，已答对的项目保留。本轮只按首次作答计数。</p>}
        <p className="quiz-prompt"><Rich s={item.prompt}/></p>
        {item.formula&&(hint||shown)&&<MathTex block s={item.formula}/>}
        {item.params&&<div className="quiz-given">{item.params.map(([name,v])=><div key={name}>{name}<b>{format(v)}</b></div>)}</div>}
        <div className="quiz-rows">
          {item.checks.map(([label,answer,options],i)=><div key={i} className="quiz-row">
            <label><span>{label}</span>
              {options?<select aria-label={label} value={answers[i]??''} disabled={shown||!!locked[i]} onChange={e=>edit(i,e.target.value)}>
                <option value="">选择判断</option>{options.map(s=><option key={s} value={s}>{s}</option>)}
              </select>:<input aria-label={label} autoComplete="off" maxLength={100} readOnly={shown||!!locked[i]} value={answers[i]??''} placeholder="填入数值或算式" onChange={e=>edit(i,e.target.value)}/>}
            </label>
            {(shown||locked[i])&&<div className={cx('quiz-result',flags[i]?'mint':'amber')}>{flags[i]?<Check/>:<X/>}参考值　{typeof answer==='number'?format(answer,10):answer}</div>}
          </div>)}
        </div>
        {shown?<div className="checked-copy">
          <p role="status" className={flags.every(Boolean)?'mint':'amber'}>{flags.every(Boolean)?'本题全部正确':'答对 '+flags.filter(Boolean).length+' / '+flags.length+' 项'}</p>
          {!flags.every(Boolean)&&<button type="button" className="text-link accent" onClick={correct}>只重填错项</button>}
          <Explanation plain label="核对思路" text={item.why}/>
        </div>:<p className="meta">数值题可用分数、根式和 pi。近似值请保留至少 4 位有效数字，允许约 0.05% 相对误差。{!locked.length&&'留空直接核对会记作本轮未答对。'}</p>}
      </div>
      <div className="modal-foot">
        <button type="button" className="btn" onClick={close}>结束自测</button>
        {!shown&&<button type="button" className="btn" onClick={swap}><Shuffle/>换题</button>}
        <button className="btn primary" type="submit">{shown?<><Shuffle/>再来一题</>:<><Check/>核对答案</>}</button>
      </div>
    </form>
  </Dialog>
}
