import {useMemo,useState,type ReactNode,type ComponentType} from 'react'
import {RotateCcw} from 'lucide-react'
import type {Scene,Camera} from '../../labs/space/scene'
import {Rich} from '../Math'
import {Notebook} from '../demos/Notebook'
import {Diagram,Slide,Tabs,box,bound,Cut,Net,Stroke,type XY} from '../demos/Diagram'
import {decimal,green,ink,muted} from '../demos/Frame'

export {Point,Guideline,Stroke,Key,region,trace,bound,mix,angle,site,box,type XY} from '../demos/Diagram'
export {blue,gold,green,grid,muted,ink,decimal as d} from '../demos/Frame'
export const r=String.raw
export const pi=Math.PI
// Keep signs readable in dynamic formulas. For plain SVG labels use decimal.
export const f=(x:number,places=3)=>String(+x.toFixed(places))
export const par=(x:number)=>x<0?'('+f(x)+')':f(x)
export const sign=(x:number)=>x<0?f(x):'+'+f(x)
export const seq=(n:number,start=0)=>Array.from({length:n},(_,i)=>i+start)
export const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0)
export const pct=(x:number,places=1)=>decimal(100*x,places)+'%'

type Dial={label:string,min:number,max:number,init:number,step:number,format:(v:number)=>string,buttons?:string[]}
export const range=(label:string,min:number,max:number,init:number,step=1,format=(v:number)=>decimal(v,4)):Dial=>({label,min,max,init,step,format})
export const modes=(label:string,buttons:string[],init=0):Dial=>({...range(label,0,buttons.length-1,init),buttons})
type Readout={caption:string,note:string}
type Solid={space:Scene,angle?:Camera,desc:string}
type StageView={study:{title:string,angle:Camera},view:{reading:string,scene:Scene},reset:number}
type Drawing=Readout&(Solid|{plot:ReactNode,desc:string,legend?:ReactNode,height?:number,point?:(x:number,y:number)=>number}|{board:ReactNode})
export type Example={title:string,controls:Dial[],draw:(...inputs:number[])=>Drawing}
export type Collection=Record<string,Example>
export const scene=(title:string,controls:Dial|Dial[],draw:Example['draw']):Example=>({title,controls:Array.isArray(controls)?controls:[controls],draw})

function SpaceFigure({title,solid,controls,reset,Stage}:{title:string,solid:Readout&Solid,controls:ReactNode,reset:()=>void,Stage?:ComponentType<StageView>}){
  const [generation,bump]=useState(0)
  const [a,b]=solid.angle??[-37,24]
  const study=useMemo(()=>({title,angle:[a,b] as Camera}),[title,a,b])
  return <figure className="concept-demo diagram graph-3d">
    <div className="between demo-title">
      <strong>{title}</strong>
      <button type="button" className="text-link" aria-label={'复原'+title} onClick={()=>{bump(x=>x+1);reset()}}><RotateCcw/>复原</button>
    </div>
    <div className="demo-inner">
      {Stage?<Stage study={study} view={{scene:solid.space,reading:solid.desc}} reset={generation}/>:<p>{solid.desc}</p>}
      <div className="demo-note">
        <div className="demo-caption"><Rich s={solid.caption}/></div>
        <p><Rich s={solid.note}/></p>
        <div className="demo-controls">{controls}</div>
      </div>
    </div>
  </figure>
}
export function Viewer({example,Stage}:{example:Example,Stage?:ComponentType<StageView>}){
  const [values,set]=useState(()=>example.controls.map(c=>c.init))
  const reset=()=>set(example.controls.map(c=>c.init))
  const adjust=(i:number,v:number)=>set(old=>old.map((k,j)=>j===i?v:k))
  const controls=example.controls.map((item,i)=>{
    const data={label:item.label,value:values[i],set:(v:number)=>adjust(i,v)}
    return item.buttons?<Tabs key={item.label} {...data} options={item.buttons}/>:<Slide key={item.label} {...data} min={item.min} max={item.max} step={item.step} display={item.format(values[i])}/>
  })
  const q=example.draw(...values)
  const args={controls,title:example.title,reset,caption:q.caption,note:q.note}
  if('space' in q)return <SpaceFigure {...args} solid={q} Stage={Stage}/>
  if('board' in q)return <Notebook {...args}>{q.board}</Notebook>
  const {point,plot,legend,desc,height}=q
  const dial=example.controls[0]
  const onPoint=point?(x:number,y:number)=>{
    const v=point(x,y)
    if(Number.isFinite(v))adjust(0,bound(+((Math.round((v-dial.min)/dial.step)*dial.step+dial.min).toFixed(8)),dial.min,dial.max))
  }:undefined
  return <Diagram {...args} legend={legend} description={desc} height={height} onPoint={onPoint}>{plot}</Diagram>
}

// Equal scales preserve lengths, angles and circular sections.
export function plane(x0:number,x1:number,y0:number,y1:number,equal=false,w=252,h=152){
  const unit=Math.min(w/(x1-x0),h/(y1-y0))
  const a=equal?unit*(x1-x0):w,b=equal?unit*(y1-y0):h
  const area=box(x0,x1,y0,y1,172-a/2,172+a/2,97-b/2,97+b/2)
  const {X,Y}=area
  const readX=(x:number)=>x0+(x-X(x0))*(x1-x0)/a
  const readY=(y:number)=>y0+(Y(y0)-y)*(y1-y0)/b
  return {...area,readX,readY}
}
export type Plane=ReturnType<typeof plane>
type ChartProps={p:Plane,x?:number[],y?:number[],names?:[string,string],children:ReactNode,clip?:boolean,axes?:boolean}
export function Chart({p,x=[],y=[],names=['x','y'],children,clip=true,axes=true}:ChartProps){
  const {X,Y,x0,x1,y0,y1,left,right,top,bottom}=p
  const zx=X(bound(0,x0,x1)),zy=Y(bound(0,y0,y1))
  return <>
    <Net area={p} x={x} y={y}/>
    {axes&&<path d={r`M${left-5} ${zy}H${right+8}m-5 -3l5 3 -5 3M${zx} ${bottom+6}V${top-8}m-3 5l3 -5 3 5`} fill="none" stroke={muted} strokeWidth="1.25"/>}
    {x.map(n=><text key={n} x={X(n)} y={bottom+20} textAnchor="middle">{decimal(n,3)}</text>)}
    {y.map(n=><text key={n} x={left-8} y={Y(n)+4} textAnchor="end">{decimal(n,3)}</text>)}
    {axes&&<><text x={right+13} y={zy+4}>{names[0]}</text><text x={zx+9} y={top-4}>{names[1]}</text></>}
    {clip?<Cut x={left-5} y={top-5} w={right-left+10} h={bottom-top+10}>{children}</Cut>:children}
  </>
}
export function Arrow({a,b,color=green,dash=false,width=2.3}:{a:XY,b:XY,color?:string,dash?:boolean,width?:number}){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
  if(len<1)return <circle cx={b[0]} cy={b[1]} fill={color} r={2.3}/>
  const k=Math.min(7,len*.65)/len
  return <g><Stroke pts={[a,b]} color={color} dash={dash} width={width}/>
    <Stroke pts={[[b[0]-k*(dx+.48*dy),b[1]-k*(dy-.48*dx)],b,[b[0]-k*(dx-.48*dy),b[1]-k*(dy+.48*dx)]]} width={width} color={color}/></g>
}
export function Label({at,children,color=ink,anchor='middle'}:{at:XY,children:ReactNode,color?:string,anchor?:'middle'|'start'|'end'}){
  return <text x={at[0]} y={at[1]} fill={color} className="outlined" textAnchor={anchor}>{children}</text>
}
type Data=(string|number)[]
export function Table({columns,rows,active=-1,em=-1}:{columns:Data,rows:Data[],active?:number,em?:number}){
  return <div className="demo-table"><table><thead><tr>{columns.map((k,i)=><th key={i} scope="col"><Rich s={String(k)}/></th>)}</tr></thead>
    <tbody>{rows.map((row,j)=><tr key={j} className={j===active?'demo-current':''}>{row.map((v,i)=>i===0?<th key={i} scope="row"><Rich s={String(v)}/></th>:<td key={i} className={i===em?'mint':''}><Rich s={String(v)}/></td>)}</tr>)}</tbody></table></div>
}
export function Steps({lines,active=-1}:{lines:[string,string][],active?:number}){
  return <ol className="worked-lines">{lines.map(([name,s],i)=><li key={i} className={active===i?'demo-current':''}><span>{name}</span><div><Rich s={s}/></div></li>)}</ol>
}

export function Tangent({p,x,y,m,color=green,dash=false,width=2}:{p:Plane,x:number,y:number,m:number,color?:string,dash?:boolean,width?:number}){
  return <Stroke pts={Number.isFinite(m)?[p.at(p.x0,y+m*(p.x0-x)),p.at(p.x1,y+m*(p.x1-x))]:[p.at(x,p.y0),p.at(x,p.y1)]} color={color} dash={dash} width={width}/>
}
export function Area({p,a,b,top,bottom=()=>0,color=green,opacity=.22,n=90}:{p:Plane,a:number,b:number,top:(x:number)=>number,bottom?:(x:number)=>number,color?:string,opacity?:number,n?:number}){
  return <Stroke pts={[...p.graph(top,a,b,n),...p.graph(bottom,a,b,n).reverse()]} width={0} fill={color} opacity={opacity}/>
}
export function factorial(n:number){let a=1;for(let k=2;k<=n;k++)a*=k;return a}
export const binom=(n:number,k:number)=>k>n||k<0?0:Math.round(factorial(n)/factorial(k)/factorial(n-k))
