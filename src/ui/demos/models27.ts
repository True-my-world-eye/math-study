const pi=Math.PI
export function signGap(a:number,x:number,y:number){
  return Math.exp(-x)*(x**4+y*y-a*(Math.expm1(x)-x))
}
export function capSlice(y:number){
  const r=Math.sqrt(Math.max(0,1-y*y))
  return {r,section:pi*r*r/2,top:2*r*y,weighted:pi*r*r*y/2}
}
export function sameEnds(x:number){
  return {f:x*(x-.5)*(x-1),d:3*x*x-3*x+.5,h:x*x*(6*x-3)}
}
export function implicitRatio(x:number){
  // In the plotted interval F_y >= 2 - x^2/3 > 0. Enclose the only root.
  let lo=-3,hi=0
  for(let i=0;i<56;i++){
    const y=(lo+hi)/2
    if(2*x*x+x*y*y+y**3+2*y>0)hi=y
    else lo=y
  }
  const y=x===1?-1:(lo+hi)/2
  const top=y*Math.log(x),bottom=x*y+1
  return {y,top,bottom,quotient:x===1?3/8:top/bottom}
}
export const rate=(x:number)=>2*Math.exp(2*x)/(2*x+1)
export function accumulate(x:number){
  let sum=rate(0)+rate(x)
  for(let i=1;i<80;i++)sum+=(i%2?4:2)*rate(x*i/80)
  return 1+sum*x/240
}
export function evenBowl(x:number){
  const a=Math.abs(x)
  const v=a*Math.sin(a)+Math.cos(a)-pi/2
  return a<=pi/2?v:-v
}
export const insideArea=(s:number)=>pi*s+2*s*Math.cos(s)-4*Math.sin(s)
export function offsetDisk(t:number){
  const inner=t>=pi/2?0:Math.cos(t)
  return {inner,radial:.5*(1-inner**2)*(Math.cos(t)+Math.sin(t))}
}
export function washer(t:number){
  const r=t+Math.cos(t),area=1-Math.sin(t)
  const volume=pi*(5*pi/4-2*t*Math.sin(t)-2*Math.cos(t)-t/2-Math.sin(2*t)/4)
  return {r,area,section:pi*(t*t-r*r),volume}
}
