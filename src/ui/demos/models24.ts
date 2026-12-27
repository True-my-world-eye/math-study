const log3=Math.log(3)
export function productArc(u:number,t:number){
  const v=Math.exp((2*t-1)*log3)
  return {x:Math.sqrt(u/v),y:Math.sqrt(u*v),v,area:(u-1/3)*log3}
}
export function triangleRange(s:number){
  const f=(x:number)=>x**3+(s-x)**3-s*s+3
  return {low:f(s/2),high:f(0)}
}
export const rootKernel=(x:number)=>2*x**3*Math.sqrt(Math.max(0,4-x*x))
export const shiftKernel=(u:number)=>(4-u)*Math.sqrt(u)
const primitive=(u:number)=>u**1.5*(8/3-2*u/5)
export const rootArea=(x:number)=>primitive(3)-primitive(Math.max(0,4-x*x))
export function fixedX(y:number){
  // At x=0 the expression has derivative >= 1-|y| with respect to z.
  let l=-3,r=0
  for(let i=0;i<56;i++){
    const z=(l+r)/2
    if(z+1>y*Math.log1p(z*z))r=z
    else l=z
  }
  return (l+r)/2
}
export function curvature(h:number){
  return {xx:(2-Math.exp(h)-Math.exp(-h))/(h*h),yy:(2+fixedX(h)+fixedX(-h))/(h*h)}
}
export function chord(x:number){
  const gap=(1-Math.cos(2*Math.PI*x))/(4*Math.PI**2)
  return {f:.1*x+gap,line:.1*x,gap,bound:x*(1-x)/2}
}
export const sliceWeight=(x:number)=>x*Math.exp(-2*x)
export function moving(t:number,volume:boolean){
  const k=volume?Math.PI:1
  const integral=(x:number)=>(2*x+1)*Math.exp(-2*x)/4
  const gain=2*k*sliceWeight(2*t),loss=k*sliceWeight(t)
  return {gain,loss,amount:k*(integral(t)-integral(2*t)),d:gain-loss}
}
export function variables(u:number,v:number){
  const x=(u+v)/5,y=(3*u-2*v)/5
  return {x,y,fu:u*Math.exp(-u)+v/25,f:u*v/25+v*v/50-(u+1)*Math.exp(-u)}
}
export function extraFree(a:number,t:number,s:number){
  const x=[1-s-2*t,1-2*t,s,t]
  return {x,aOk:Math.abs(s+t)<1e-8,bOk:Math.abs((a-1)*(s+t))<1e-8,residual:(a-1)*(s+t)}
}
