import {axis,pin,scene,stroke,surface,blend,type Scene,type Vec,type Hue} from '../../labs/space/scene'
export {axis,pin,scene as world,stroke,surface,blend,type Scene,type Vec,type Hue}
export const glass={u:16,v:48,glass:true,uLines:4,vLines:8,rim:false,alpha:.38}
export const mesh={u:32,v:32,glass:false,uLines:4,vLines:4,alpha:.36}
export const path3=(fn:(t:number)=>Vec,n=90)=>Array.from({length:n+1},(_,i)=>fn(i/n))
export const cyl=(radius:number,t:number,h:number):Vec=>[radius*Math.cos(t),radius*Math.sin(t),h]
export function ring(s:Scene,z:number,r:number,hue:Hue='jade',dash=false,x=0,y=0){
  if(r>0)stroke(s,path3(t=>[x+r*Math.cos(2*Math.PI*t),y+r*Math.sin(2*Math.PI*t),z]),hue,1.9,{dash})
}
export function disk(s:Scene,z:number,r:number,hue:Hue='sand',hole=0,faint=false){
  if(r<=0)return
  if(r>hole)surface(s,hue,(u,v)=>cyl(hole+(r-hole)*u,2*Math.PI*v,z),{v:64,u:2,rim:false,glass:faint})
  ring(s,z,r,hue)
  if(hole>0)ring(s,z,hole,hue)
}
export function axes(s:Scene,x=1.5,y=x,z=x){
  axis(s,[-x*.22,0,0],[x,0,0],'x')
  axis(s,[0,-y*.22,0],[0,y,0],'y')
  axis(s,[0,0,-z*.22],[0,0,z],'z')
}
export function bounds(s:Scene,a:Vec,b:Vec){
  for(const x of [a[0],b[0]])for(const y of [a[1],b[1]])for(const z of [a[2],b[2]])s.extent.push([x,y,z])
}
export const dot3=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross3=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-b[2]*a[0],a[0]*b[1]-b[0]*a[1]]
export const scale=(a:Vec,k:number):Vec=>[a[0]*k,a[1]*k,a[2]*k]
export const plus=(a:Vec,b:Vec):Vec=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export function vector(s:Scene,o:Vec,v:Vec,hue:Hue='sand',text?:string){
  const len=Math.hypot(...v)
  if(len<1e-8){pin(s,o,hue,text);return}
  const end=plus(o,v),base=blend(o,end,1-Math.min(.35,.18/len))
  const u=cross3(v,Math.abs(v[2])>.8*len?[1,0,0]:[0,0,1])
  const w=cross3(v,u)
  const through={through:true}
  stroke(s,[o,end],hue,2.6,through)
  for(const t of [u,w]){
    const e=scale(t,Math.min(len*.175,.09)/Math.hypot(...t))
    stroke(s,[plus(base,e),end,plus(base,scale(e,-1))],hue,1.8,through)
  }
  if(text)pin(s,end,hue,text,2.1)
}
