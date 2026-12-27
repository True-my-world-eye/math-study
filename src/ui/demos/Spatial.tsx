import {useMemo,useState} from 'react'
import {RotateCcw} from 'lucide-react'
import {Stage} from '../../labs/space/Stage'
import {Rich} from '../Math'
import {Guideline,Point,Slide,Stroke,Tabs,box} from './Diagram'
import {decimal,gold} from './Frame'
import {firstSolids} from './solids'

function Profile({data}:{data:number[]}){
  const scale=Math.max(...data.map(Math.abs),.00001)
  const {at}=box(-1,1,-scale,scale,78,243,10,87)
  const xs=data.map((y,i)=>at(i*2/(data.length-1)-1,y))
  const left=decimal(data[0],4),right=decimal(data.at(-1)!,4)
  return <div className="cut-profile">
    <span>正看截线 · 虚线与驻点等高</span>
    <svg viewBox="0 0 320 98" className="demo-drawing" role="img" aria-label={'两端高度相对驻点的变化分别为 '+left+' 和 '+right}>
      <Guideline pts={[at(-1,0),at(1,0)]}/>
      <Stroke pts={xs} color={gold}/>
      <Point xy={at(0,0)} color="var(--bright)"/>
      <text x="70" y={xs[0][1]+5} textAnchor="end" fill={gold}>{left}</text>
      <text x="251" y={xs.at(-1)![1]+5} fill={gold}>{right}</text>
    </svg>
  </div>
}

export function Spatial({id}:{id:string}){
  const model=firstSolids[id]
  const [n,set]=useState(model.initial[0])
  const [mode,choose]=useState(model.initial[1])
  const [version,increase]=useState(0)
  const item=useMemo(()=>model.build(n,mode),[model,n,mode])
  const view=useMemo(()=>({scene:item.s,reading:item.text.replaceAll('$','')}),[item])
  const reset=()=>{increase(t=>t+1);set(model.initial[0]);choose(model.initial[1])}
  return <figure className="concept-demo diagram graph-3d">
    <div className="between demo-title">
      <strong>{model.title}</strong>
      <button type="button" className="text-link" aria-label={'复原'+model.title} onClick={reset}><RotateCcw/>复原</button>
    </div>
    <div className="demo-inner">
      <Stage study={model} view={view} reset={version}/>
      <div className="demo-note">
        <div className="demo-caption"><Rich s={item.math}/></div>
        <p><Rich s={item.text}/></p>
        <div className="demo-controls">
          {item.profile&&<Profile data={item.profile}/>}
          {model.labels&&<Tabs label={model.action} options={model.labels} value={mode} set={choose}/>}
          <Slide label={item.label} value={n} min={item.min} max={item.max} step={item.step} display={item.display} set={set}/>
          {item.presets&&<Tabs label="常用取值" options={item.presets.map(p=>p[1])} set={i=>set(item.presets![i][0])} value={item.presets.findIndex(p=>p[0]===n)}/>}
        </div>
      </div>
    </div>
  </figure>
}
