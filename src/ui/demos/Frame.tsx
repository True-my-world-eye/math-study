import type {ReactNode} from 'react'
import {RotateCcw} from 'lucide-react'
import {Rich} from '../Math'

type FrameProps={
  title:string
  desc:string
  children:ReactNode
  label:string
  min:number
  max:number
  step?:number
  value:number
  valueText?:string
  set:(n:number)=>void
  init:number
  caption:string
  detail:string
}
export function DemoFrame({title,desc,children,label,min,max,value,valueText,set,step=1,init,caption,detail}:FrameProps){
  return <figure className="concept-demo">
    <div className="between demo-title">
      <strong>{title}</strong>
      <button type="button" className="text-link" aria-label={'重置'+title} onClick={()=>set(init)}><RotateCcw/>复原</button>
    </div>
    <div className="demo-inner">
      <svg viewBox="0 0 336 200" role="img" aria-label={desc} className="demo-drawing">
        <title>{desc}</title>
        {children}
      </svg>
      <div className="demo-note">
        <div className="demo-caption"><Rich s={caption}/></div>
        <p><Rich s={detail}/></p>
        <label className="demo-param">
          <span>{label}</span><output>{valueText??value}</output>
          <input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(e.target.valueAsNumber)} aria-label={label} aria-valuetext={valueText}/>
        </label>
      </div>
    </div>
  </figure>
}
export const green='var(--mint)',blue='var(--sky)',gold='var(--gold)',muted='var(--axis)',grid='var(--grid-line)',ink='var(--text)'
export const decimal=(v:number,k=2)=>String(+v.toFixed(k)).replace(/^-/,'−')
export const curve=(count:number,point:(t:number)=>[number,number])=>Array.from({length:count+1},(_,i)=>{
  const [x,y]=point(i/count)
  return (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)
}).join(' ')
export function Axes({x=168,y=100,left=17,right=319,top=13,bottom=182,xname='x',yname='y'}:{
  x?:number,y?:number,left?:number,right?:number,top?:number,bottom?:number,xname?:string,yname?:string
}){
  return <>
    <path d={'M'+left+' '+y+'H'+right+'m-5 -3l5 3 -5 3M'+x+' '+bottom+'V'+top+'m-3 5l3 -5 3 5'} stroke={muted} strokeWidth="1.25" fill="none"/>
    <text x={right-4} y={y-9} textAnchor="end">{xname}</text>
    <text x={x+9} y={top+7}>{yname}</text>
  </>
}
