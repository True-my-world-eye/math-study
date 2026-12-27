import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent} from 'react'
import {Expand,Maximize2,Minimize2,Move3d} from 'lucide-react'
import {useRoom} from '../../ui/Room'
import {cx} from '../../ui/Kit'
import {draw} from './render'
import type {Camera} from './scene'
import type {SpaceModel,StudyView} from './types'

const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
type SpaceProps={study:Pick<SpaceModel,"title"|"angle">,view:Pick<StudyView,"reading"|"scene">,reset:number,small?:boolean}
export function Stage({study,view,reset,small}:SpaceProps){
  const {theme}=useRoom()
  const canvas=useRef<HTMLCanvasElement>(null)
  const [size,resize]=useState(0)
  const [angle,turn]=useState<Camera>(study.angle)
  const [expanded,expand]=useState(false)
  const [moving,drag]=useState(false)
  const from=useRef({x:0,y:0,angle})
  useEffect(()=>turn(study.angle),[reset,study])
  useLayoutEffect(()=>{
    const screen=canvas.current!
    const watcher=new ResizeObserver(()=>resize(k=>k+1))
    watcher.observe(screen)
    return ()=>watcher.disconnect()
  },[])
  useLayoutEffect(()=>{
    if(canvas.current)draw(canvas.current,view.scene,angle,theme==='light',moving)
  },[view,angle,size,theme,moving,expanded])
  const rotate=(a:number,b:number)=>turn([a%360,clamp(b,-86,89)])
  const pointer=(e:PointerEvent<HTMLCanvasElement>)=>{
    if(!e.isPrimary)return
    const target=e.currentTarget
    if(e.type==='pointerdown'&&e.button===0){
      target.setPointerCapture(e.pointerId)
      drag(true);from.current={x:e.clientX,y:e.clientY,angle}
    }else if(e.type==='pointermove'&&target.hasPointerCapture(e.pointerId)){
      const f=from.current
      const k=180/Math.max(225,target.clientWidth)
      rotate(f.angle[0]+(f.x-e.clientX)*k,f.angle[1]+(e.clientY-f.y)*k)
    }
  }
  if(small)return <div className="diagram-preview scene-preview" aria-hidden="true"><canvas ref={canvas}/></div>
  return <div className={cx('space-stage',expanded&&'roomy')}>
    <div className="between">
      <span className="row meta"><Move3d/>拖动旋转 · 方向键微调</span>
      <div className="row">
        <button className="icon" title="初始视角" aria-label="初始视角" onClick={()=>turn(study.angle)}><Expand/></button>
        <button className="icon" title={expanded?'缩小图形':'放大图形'} aria-label={expanded?'缩小图形':'放大图形'} onClick={()=>expand(!expanded)}>{expanded?<Minimize2/>:<Maximize2/>}</button>
      </div>
    </div>
    <canvas ref={canvas} role="img" tabIndex={0} aria-label={study.title+'，拖动或按方向键旋转，Home 恢复视角。'+view.reading}
      onPointerDown={pointer} onPointerMove={pointer} onLostPointerCapture={()=>drag(false)}
      onKeyDown={e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return
        e.preventDefault()
        e.stopPropagation()
        if(e.key==='Home')turn(study.angle)
        else rotate(angle[0]+(e.key==='ArrowLeft'?6:e.key==='ArrowRight'?-6:0),angle[1]+(e.key==='ArrowDown'?5:e.key==='ArrowUp'?-5:0))
      }}/>
  </div>
}
