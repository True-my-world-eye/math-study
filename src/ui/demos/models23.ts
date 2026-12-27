export function contact(x:number){
  const m=1-Math.log(x)
  const stop=m<0?-x/m:null
  return {m,stop,y:x*(m+1),triangle:stop===null?null:x*stop/2,total:x*x*(1.25-.5*Math.log(x))-1.25}
}
export function nearZero(x:number){
  if(x===0)return 0
  // On |x| <= .31 the root near zero is bracketed by -.32 and 0.
  let lo=-.32,hi=0
  for(let i=0;i<56;i++){
    const y=(lo+hi)/2
    if(Math.expm1(x)+y*y+y-Math.log1p(x)*Math.cos(y)>0)hi=y
    else lo=y
  }
  return (lo+hi)/2
}
export function valley(x:number){
  const p=x*x,q=p*x
  return {p,q,mid:(p+q)/2,least:-((p-q)**2)/4}
}
export function bottom(y:number){
  const x=-Math.exp(Math.cos(y))
  return {x,minimum:-x*x/2}
}
export function farStrip(x:number){
  const leftArea=Math.asinh(1/x),leftVolume=Math.PI*(1/x-Math.atan(1/x))
  return {r:1/(x*Math.hypot(1,x)),area:Math.asinh(1)-leftArea,volume:Math.PI*(1-Math.PI/4)-leftVolume,leftArea,leftVolume}
}
export function around(c:number){
  const f=(x:number)=>x*x-2*c*x
  return {f,left:f(-1),right:f(1),sum:f(1)+f(-1),requirement:Math.abs(f(1)-f(-1))/2}
}
export function ellipseRadius(theta:number){
  const c=Math.cos(theta),s=Math.sin(theta)
  const inner=1/Math.sqrt(1-c*s)
  return {inner,outer:Math.SQRT2*inner,kernel:Math.LN2/(2*(1+2*c*c))}
}
export function congruent(u:number,v:number){
  const a=1-u+v
  return {x:a,f:a*a+2*u*u+2*v*v+2*a*u-2*a*v,g:1+(u+v)**2,xLen:a*a+u*u+v*v,yLen:1+u*u+v*v}
}
export function heavyTail(m:number){
  const limit=Math.expm1(m),mass=-Math.expm1(-m)
  return {limit,mass,moment:m-mass}
}
