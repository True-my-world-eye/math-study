export function splitArea(x:number){
  const q=(x-1)**2+1
  const a=1/(5*(x+1)),b=(1-x)/(5*q),c=2/(5*q)
  const area=(Math.log1p(x)-.5*Math.log(q/2)+2*(Math.atan(x-1)+Math.PI/4))/5
  return {a,b,c,height:a+b+c,area}
}
export function alongRay(u:number,y:number){
  const t=Math.log(u)
  return {x:u*y,y,g:1+2*t+t*t/2,gx:(2+t)/(u*y)}
}
export function fourSlopes(h:number){
  return [-1.5-h,-.75,.75,1.5+h]
}
export function iterate(c:number,n:number){
  return {s:1+n*c,t:1+n*c,u:1+c/2+n*c}
}
export function trialLimit(slope:number,x:number){
  if(x===0)return 2-slope
  const y=2+slope*x
  return (x*y-Math.expm1(2*Math.sin(x)))/Math.log1p(-x*x)
}
