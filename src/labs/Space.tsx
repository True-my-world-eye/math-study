import {useMemo,useState,type PointerEvent} from 'react'
import {RotateCcw} from 'lucide-react'
import {MathTex,Rich} from '../ui/Math'
import {Segments} from '../ui/Kit'
import {Explanation,LabTable,Results} from './Output'
import {sliderStyle} from './Graphs'
import {Stage} from './space/Stage'
import {tangent} from './space/tangent'
import {slices,density} from './space/prism'
import {planes} from './space/planes'
import {quadric} from './space/quadric'
import {rotation} from './space/rotation'
import type {SpaceModel} from './space/types'

export const spaces:Record<string,SpaceModel>={solid:rotation,planes,quadric,'plane-local':tangent,'volume-slice':slices,'density-slice':density}
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
const start=(study:SpaceModel)=>study.fields.map(row=>row[5])
export function SpacePreview({id}:{id:string}){
  const study=spaces[id]
  const view=useMemo(()=>study.evaluate(start(study),study.initial),[study])
  return <Stage small study={study} view={view} reset={0}/>
}
export default function Space({id,args}:{id:string,args?:string[]}){
  const study=spaces[id]
  const initial=()=>args?.map(Number)??start(study)
  const [values,change]=useState(initial)
  const [mode,choose]=useState(study.initial)
  const [version,bump]=useState(0)
  const view=useMemo(()=>study.evaluate(values,mode),[study,values,mode])
  const reset=()=>{change(initial());choose(study.initial);bump(i=>i+1)}
  const adjust=(e:PointerEvent<HTMLDivElement>)=>{
    if(!view.drag||e.buttons!==1||!e.isPrimary)return
    const svg=e.currentTarget.querySelector('svg')
    const mx=svg?.getScreenCTM()
    if(!svg||!mx)return
    if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
    else if(!e.currentTarget.hasPointerCapture(e.pointerId))return
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(mx.inverse())
    const next=view.drag(pt.x/svg.viewBox.baseVal.width,pt.y/svg.viewBox.baseVal.height)
    if(!next.length)return
    change(next.map((v,i)=>{
      const [,,l,h,d]=study.fields[i]
      return +clamp(l+d*Math.round((v-l)/d),l,h).toFixed(6)
    }))
  }
  return <div className="experiment-body stack">
    <div className="lab-main surface space-lab">
      <section className="lab-stage">
        <div className="between wrap">
          <MathTex s={view.formula} block/>
          {study.modes.length>1&&<Segments label="观察方式" options={study.modes} value={mode} onChange={choose}/>}
        </div>
        <Stage study={study} view={view} reset={version}/>
        <div className="actions plot-presets">
          {study.examples.map(([label,s,m])=><button className="pill" key={label} onClick={()=>{change(s);if(m)choose(m)}} aria-pressed={(!m||mode===m)&&s.every((v,i)=>values[i]===v)}>{label}</button>)}
        </div>
        <p className="scene-reading"><Rich s={view.reading}/></p>
      </section>
      <section className="lab-settings">
        <div className="between"><h2>{study.title}</h2><button className="text-link" onClick={reset}><RotateCcw/>重置</button></div>
        <p>{study.task}</p>
        {view.trace&&<figure className="scene-trace">
          <div className={view.drag?'interactive-plot':''} onPointerDown={adjust} onPointerMove={adjust}>{view.trace}</div>
          <figcaption>{study.caption}</figcaption>
        </figure>}
        <div className="lab-sliders">
          {study.fields.map(([sym,label,min,max,step,,display],i)=>{
            const v=values[i],shown=display?display(v):String(v)
            return <div key={sym} className="lab-slider">
              <label>{label}</label>
              <label className="slider-row"><MathTex s={sym}/>
                <input type="range" aria-label={label} aria-valuetext={shown} min={min} max={max} step={step} value={v}
                  style={sliderStyle(v,min,max)} onChange={e=>change(values.map((p,j)=>i===j?Number(e.target.value):p))}/>
                <output>{shown}</output>
              </label>
            </div>
          })}
        </div>
        <Results values={view.values}/>
      </section>
    </div>
    <section className="surface pad space-derivation">
      <div className="between wrap"><h2>{view.steps?'分段计算':'列式核对'}</h2>{view.steps&&<small className="meta">选择一段观察它的截面</small>}</div>
      {view.steps&&<div className="space-steps">{view.steps.map(({title,math,active,go})=>
        <button type="button" key={title} onClick={()=>{
          change(go)
          const top=document.querySelector('.space-stage')
          if(top&&top.getBoundingClientRect().top<60)top.scrollIntoView({block:'start'})
        }} aria-pressed={active}>
          <span>{title}</span><MathTex s={math} block/>
        </button>)}</div>}
      <MathTex s={view.line} block/>
      <Explanation plain text={view.why} note={view.note} label="怎样判断"/>
    </section>
    {view.table&&<div className="surface pad"><LabTable table={view.table}/></div>}
  </div>
}
