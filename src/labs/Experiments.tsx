import {useState,type PointerEvent} from 'react'
import {MousePointer2,RotateCcw} from 'lucide-react'
import {calculusGraphs} from './calculus-graphs'
import {vectorGraphs} from './vector-graphs'
import {probGraphs} from './prob-graphs'
import {Slider} from './Graphs'
import type {Diagram} from './draw'
import {MathTex} from '../ui/Math'
import {Results,Explanation,LabTable} from './Output'

export const diagrams:Record<string,Diagram>={...calculusGraphs,...vectorGraphs,...probGraphs}
export function Preview({id}:{id:string}){
  const d=diagrams[id]
  return <div className="diagram-preview" aria-hidden="true">{d.render(...d.inputs.map(p=>p[5])).picture}</div>
}
export function Experiment({id,args}:{id:string,args?:string[]}){
  const d=diagrams[id],init=()=>args?.map(Number)??d.inputs.map(p=>p[5])
  const [v,change]=useState(init)
  const {picture,values,why,note,formula,table}=d.render(...v)
  const set=(i:number,k:number)=>change(v.map((x,j)=>i===j?k:x))
  const adjust=(e:PointerEvent<HTMLDivElement>)=>{
    if(!d.scrub||e.buttons!==1||!e.isPrimary)return
    const svg=e.currentTarget.querySelector<SVGSVGElement>('svg.plot')
    const matrix=svg?.getScreenCTM()
    if(!matrix||!svg)return
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
    const next=v.slice()
    for(const [i,point] of d.scrub(x/svg.viewBox.baseVal.width,y/svg.viewBox.baseVal.height,v)){
      const [,,min,max,step]=d.inputs[i]
      next[i]=+Math.min(max,Math.max(min,Math.round((point-min)/step)*step+min)).toFixed(5)
    }
    change(next)
  }
  return <div className="experiment-body stack">
    <div className="lab-main surface">
      <div className="lab-stage">
        <MathTex s={formula??d.formula} block/>
        <div className={'plot-wrap'+(d.scrub?' interactive-plot':'')} onPointerDown={e=>{if(d.scrub){e.currentTarget.setPointerCapture(e.pointerId);adjust(e)}}} onPointerMove={adjust}>{picture}</div>
        <div className="actions plot-presets">
          {d.presets.map(([label,vs])=><button className="pill" key={label} onClick={()=>change(vs)} aria-pressed={vs.every((x,i)=>x===v[i])}>{label}</button>)}
          {d.scrub&&<span className="meta"><MousePointer2/>可在图中拖动</span>}
        </div>
      </div>
      <div className="lab-settings">
        <div className="between"><h2>调整参数</h2><button className="text-link" onClick={()=>change(init())}><RotateCcw/>重置</button></div>
        <p>{d.task}</p>
        <div className="lab-sliders">{d.inputs.map(([sym,name,min,max,step],i)=><div className="lab-slider" key={sym}>
          <label>{name}</label>
          <Slider sym={sym} name={name} min={min} max={max} step={step} value={v[i]} set={k=>set(i,k)}/>
        </div>)}</div>
        <Results values={values}/>
      </div>
    </div>
    <Explanation label="怎样读这张图" text={why} note={note}/>
    {table&&<div className="surface pad"><LabTable table={table}/></div>}
  </div>
}
