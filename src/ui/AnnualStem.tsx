import {useState,type ReactNode} from 'react'
import {Maximize2} from 'lucide-react'
import {answerLetters,origin,type Question} from '../core/model'
import {Detail,type Drawing} from './StemDetail'
import {figureOptions,type StemCrop,type StemText} from '../core/teaching'
import {ImageDialog,ReadingSize,SheetImage} from './Kit'
import {Rich} from './Math'

const pref='room:annual-layout'
function initial(){
  try{
    const layout=localStorage.getItem(pref)
    if(layout==='flow'||layout==='scan')return layout==='flow'
  }catch{/* use the viewport */}
  return typeof matchMedia==='function'&&matchMedia('(max-width: 680px)').matches
}

export function Figure({q,rect,label,render}:{render?:(pic:ReactNode)=>ReactNode}&Drawing){
  const [show,set]=useState(false)
  const [,,,w,h]=rect
  const detail=<Detail q={q} rect={rect} label={label}/>
  const zoom='放大'+label
  return <div className={render?'figure-card':'figure-preview'} style={render?undefined:{maxWidth:Math.min(w,660,Math.max(205,326*w/h))}}>
    {render?<>{render(detail)}
      <button type="button" className="icon enlarge-choice" onClick={()=>set(true)} aria-label={zoom} title={zoom}><Maximize2/></button>
    </>:<button className="figure-button" type="button" onClick={()=>set(true)} aria-label={zoom} title={zoom}>
      {detail}<span><Maximize2/> 放大查看</span>
    </button>}
    {show&&<ImageDialog label={origin(q)+' · '+label} close={()=>set(false)}>{detail}</ImageDialog>}
  </div>
}

export function Reflow({q,data}:{q:Question,data:StemText}){
  const {crops}=data
  const drawings=figureOptions(data)?crops?.slice(0,-4):crops
  return <div className="question-text flexible-text">
    {data.paragraphs.map((s,i)=><div key={i}><Rich s={s}/></div>)}
    {data.illustration&&(crops?.length?!!drawings?.length&&<div className="figure-row">
      {drawings.map((rect,i)=><Figure key={i} q={q} rect={rect} label={drawings.length>1?'题图 '+(i+1):'题图'}/>)}
    </div>:<SheetImage q={q} eager/>)}
    {q.teaching?.supplement&&<small className="stem-note">题面校勘 · {q.teaching.supplement.source}</small>}
  </div>
}
export type ShowChoices=(options?:string[],drawings?:StemCrop[])=>ReactNode
export function AnnualStem({q,eager,choices,compact=false}:{q:Question,eager:boolean,choices?:ShowChoices,compact?:boolean}){
  const [flow,set]=useState(()=>compact||initial())
  const view=q.teaching?.stem
  const web=q.paper?.typeset
  const active=!!view&&(web||flow)
  const drawings=active?figureOptions(view):undefined
  function select(on:boolean){
    set(on)
    if(compact)return
    try{localStorage.setItem(pref,on?'flow':'scan')}catch{/* optional view preference */}
  }
  return <div className={active?'annual-reader flowing':'annual-reader'}>
    {view&&<div className="reader-bar">
      {web?<small className="meta">{view.illustration?'题意重排 · 图表重绘':'题意重排'}</small>:<div role="group" aria-label="题面显示方式" className="segments">
        <button type="button" aria-pressed={active} onClick={()=>select(true)} title="按本机题目整理，疑义请对照原图">重排题面</button>
        <button type="button" aria-pressed={!active} onClick={()=>select(false)}>资料原图</button>
      </div>}
      {active&&!compact&&<ReadingSize/>}
    </div>}
    {active?<Reflow q={q} data={view}/>:<SheetImage q={q} eager={eager}/>}
    {choices?choices(active?view.options:undefined,drawings):active&&view.options&&(
      drawings?<div className="picture-choices">{drawings.map((rect,i)=>
        <Figure key={i} q={q} rect={rect} label={'选项 '+answerLetters[i]} render={pic=><div className="choice-print"><b>{answerLetters[i]}</b>{pic}</div>}/>
      )}</div>:<div className="static-options">
        {view.options.map((s,i)=><div key={i}><b>{answerLetters[i]}.</b><span><Rich s={s}/></span></div>)}
      </div>
    )}
  </div>
}
