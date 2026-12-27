import {useId,type ReactNode,type PointerEvent} from 'react'
import {RotateCcw} from 'lucide-react'
import {Rich} from '../Math'
import {green,muted,grid} from './Frame'

export type XY=[number,number]
export const pt=([a,b]:XY)=>a.toFixed(3)+' '+b.toFixed(3)
export const trace=(n:number,f:(v:number)=>XY)=>Array.from({length:n+1},(_,i)=>f(i/n))
export const line=(points:XY[])=>'M'+points.map(pt).join('L')
export const region=(points:XY[])=>line(points)+'Z'
export const bound=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const angle=(deg:number)=>Math.PI*deg/180
export const site=(x:number,y:number)=>(r:number,t:number):XY=>[x+r*Math.cos(t),y-r*Math.sin(t)]
export function box(x0:number,x1:number,y0:number,y1:number,left=28,right=310,top=20,bottom=177){
  const X=(x:number)=>mix(left,right,(x-x0)/(x1-x0))
  const Y=(y:number)=>mix(bottom,top,(y-y0)/(y1-y0))
  const at=(x:number,y:number):XY=>[X(x),Y(y)]
  const graph=(fn:(x:number)=>number,a=x0,b=x1,n=108)=>trace(n,u=>{
    const x=mix(a,b,u)
    return at(x,fn(x))
  })
  return {X,Y,at,graph,x0,x1,y0,y1,left,right,top,bottom}
}

type Props={
  title:string
  description:string
  caption:string
  note:string
  children:ReactNode
  controls:ReactNode
  reset:()=>void
  onPoint?:(x:number,y:number)=>void
  height?:number
  legend?:ReactNode
  wide?:boolean
}
export function Diagram({title,description,caption,note,controls,reset,onPoint,children,height=204,legend,wide}:Props){
  const point=(e:PointerEvent<SVGSVGElement>)=>{
    if(!onPoint)return
    const svg=e.currentTarget
    const matrix=svg.getScreenCTM()
    if(!matrix)return
    const loc=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
    onPoint(loc.x,loc.y)
  }
  return <figure className={'concept-demo diagram'+(wide?' wide-diagram':'')}>
    <div className="between demo-title">
      <strong>{title}</strong>
      <button type="button" className="text-link" aria-label={'复原'+title} onClick={reset}><RotateCcw/>复原</button>
    </div>
    <div className="demo-inner">
      <div>
        <svg viewBox={'0 0 336 '+height} role="img" aria-label={description} className={'demo-drawing'+(onPoint?' adjustable':'')}
          onPointerDown={e=>{if(!onPoint||!e.isPrimary||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);point(e)}}
          onPointerMove={e=>{if(onPoint&&e.currentTarget.hasPointerCapture(e.pointerId))point(e)}}>
          <title>{description}</title>
          {children}
        </svg>
        {legend&&<div className="diagram-key">{legend}</div>}
      </div>
      <div className="demo-note">
        <div className="demo-caption"><Rich s={caption}/></div>
        <p><Rich s={note}/></p>
        <div className="demo-controls">{controls}</div>
      </div>
    </div>
  </figure>
}
export function Key({color=green,children,dash=false,dot=false}:{color?:string,children:ReactNode,dash?:boolean,dot?:boolean}){
  return <span><svg aria-hidden="true" viewBox="0 0 17 12" width="17" height="12">{dot?<circle cx={9} cy={6} r={4} fill={color}/>:<path d="M0 6H17" stroke={color} strokeWidth={2.5} strokeDasharray={dash?'4 3':undefined}/>}</svg>{children}</span>
}
export function Slide({label,value,min=0,max,step=1,set,display}:{label:string,value:number,min?:number,max:number,step?:number,set:(n:number)=>void,display?:string}){
  const id=useId()
  return <div className="demo-param">
    <label htmlFor={id}>{label}</label><output htmlFor={id}>{display??value}</output>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e=>set(e.target.valueAsNumber)} aria-valuetext={display}/>
  </div>
}
export function Tabs({label,options,value,set}:{label:string,options:(string|number)[],value:number,set:(n:number)=>void}){
  return <div className="demo-tabs" role="group" aria-label={label}>
    {options.map((k,i)=><button key={k} type="button" aria-pressed={i===value} onClick={()=>set(i)}>{k}</button>)}
  </div>
}
export function Cut({x,y,w,h,children}:{x:number,y:number,w:number,h:number,children:ReactNode}){
  const clip=useId()
  return <><defs><clipPath id={clip}><rect x={x} y={y} width={w} height={h}/></clipPath></defs>
    <g clipPath={'url(#'+clip+')'}>{children}</g></>
}
export function Point({xy,color=green,r=4,open=false}:{xy:XY,color?:string,r?:number,open?:boolean}){
  return <circle cx={xy[0]} cy={xy[1]} r={r} stroke={open?color:'var(--plot-bg)'} fill={open?'var(--plot-bg)':color} strokeWidth={open?1.75:1.3}/>
}
export function Stroke({pts,dash=false,color=green,width=2.3,fill='none',opacity=.18}:{pts:XY[],dash?:boolean,color?:string,width?:number,fill?:string,opacity?:number}){
  return <path d={line(pts)} stroke={color} strokeWidth={width} strokeDasharray={dash?'4 3':undefined} fill={fill} fillOpacity={opacity} strokeLinejoin="round" strokeLinecap="round"/>
}
export function Net({area,x,y}:{area:ReturnType<typeof box>,x:number[],y:number[]}){
  return <g stroke={grid} strokeWidth=".9">
    {x.map(t=><path key={'x'+t} d={'M'+area.X(t)+' '+area.top+'V'+area.bottom}/>)}
    {y.map(t=><path key={'y'+t} d={'M'+area.left+' '+area.Y(t)+'H'+area.right}/>)}
  </g>
}
export function Guideline({pts,color=muted}:{pts:XY[],color?:string}){
  return <Stroke pts={pts} width={1.25} dash color={color}/>
}
