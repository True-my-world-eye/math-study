import {arc} from '../common'

export type Vec=[number,number,number]
export type Camera=[azimuth:number,elevation:number]
export type Hue='jade'|'sand'|'sky'|'slate'|'ink'|'rose'|'pearl'
export interface Patch {
  grid: Vec[][]
  hue: Hue
  glass?: boolean
}
export interface Trace {
  path: Vec[]
  hue: Hue
  width: number
  dash?: boolean
  alpha?: number
  through?: boolean
}
export interface Pin {
  point: Vec
  hue: Hue
  radius: number
  text?: string
}
export type Scene={surfaces:Patch[],wires:Trace[],pins:Pin[],extent:Vec[]}

export const scene=():Scene=>({surfaces:[],wires:[],pins:[],extent:[]})
export const blend=(a:Vec,b:Vec,s:number):Vec=>[
  a[0]+s*(b[0]-a[0]),a[1]+s*(b[1]-a[1]),a[2]+s*(b[2]-a[2])
]
export function stroke(s:Scene,path:Vec[],hue:Hue='slate',width=1,opts:Partial<Pick<Trace,'dash'|'alpha'|'through'>>={}){
  if(path.length>1)s.wires.push({path,hue,width,...opts})
}
export function pin(s:Scene,point:Vec,hue:Hue='ink',text?:string,radius=3){
  s.pins.push({point,hue,radius,text})
}
type GridOpts={
  u?:number,v?:number,glass?:boolean
  uLines?:number,vLines?:number,ink?:Hue,alpha?:number,rim?:boolean
}
/** A parametrized patch on the unit square. Normals and visibility come from its 3D geometry. */
export function surface(s:Scene,hue:Hue,at:(u:number,v:number)=>Vec,options:GridOpts={}){
  const {u=1,v=1,glass=false,uLines=0,vLines=0,ink=hue,alpha=.4,rim=true}=options
  const grid=arc(0,1,u).map(a=>arc(0,1,v).map(b=>at(a,b)))
  s.surfaces.push({grid,hue,glass})
  const line=(path:Vec[],edge:boolean)=>{
    if(edge&&rim)stroke(s,path,ink,1.45,{alpha:Math.min(1,alpha+.44)})
    if(!edge)stroke(s,path,ink,.75,{alpha})
  }
  for(let i=0;i<=u;i++)if(i===0||i===u||uLines&&i%uLines===0)line(grid[i],i===0||i===u)
  for(let j=0;j<=v;j++)if(j===0||j===v||vLines&&j%vLines===0)line(grid.map(row=>row[j]),j===0||j===v)
}
export function axis(s:Scene,start:Vec,stop:Vec,name:string,hue:Hue='slate'){
  stroke(s,[start,stop],hue,1.25,{alpha:.88})
  pin(s,stop,hue,name,1.65)
}
export function floor(s:Scene,xs:[number,number],ys:[number,number],z:number,count=10){
  for(const t of arc(0,1,count)){
    const x=xs[0]+(xs[1]-xs[0])*t,y=ys[0]+(ys[1]-ys[0])*t
    stroke(s,[[x,ys[0],z],[x,ys[1],z]],'slate',.85,{alpha:.24})
    stroke(s,[[xs[0],y,z],[xs[1],y,z]],'slate',.85,{alpha:.24})
  }
}
export function project(s:Scene,angle:Camera,width:number,height:number){
  const a=angle[0]*Math.PI/180,b=angle[1]*Math.PI/180
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
  const turn=([x,y,z]:Vec):Vec=>[ca*x+sa*y,(sa*x-ca*y)*sb-cb*z,(sa*x-ca*y)*cb+sb*z]
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  function include(v:Vec){
    const [x,y]=turn(v)
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
  if(s.extent.length)s.extent.forEach(include)
  else{
    for(const patch of s.surfaces)for(const row of patch.grid)row.forEach(include)
    for(const trace of s.wires)trace.path.forEach(include)
    for(const p of s.pins)include(p.point)
  }
  const factor=Math.min(width*.85/Math.max(.05,x1-x0),height*.83/Math.max(.05,y1-y0))
  return (point:Vec):Vec=>{
    const [x,y,z]=turn(point)
    return [width/2+(x-(x0+x1)/2)*factor,height/2+(y-(y0+y1)/2)*factor,z*factor]
  }
}
