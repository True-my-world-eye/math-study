const pi=Math.PI
export function exactPair(u:number){
  const main=-2*Math.sinh(u-1),f=u+main
  return {f,h:f/u,k:main/u}
}
export function arcXY(t:number):[number,number]{
  const a=pi*(4/3+t)
  return [Math.cos(a),Math.sin(a)/Math.sqrt(3)]
}
export function triplet(x:number){
  return {f:x+x*x/3-1/9,F:(x**3-x)/9,first:(3*x*x-1)/9,second:2*x/3}
}
export function cubeUpper(x:number){
  const u=x**3,area=u+u*u/2
  return {u,area,f:x===0?0:area/x,derivative:2*x+2.5*x**4}
}
export const corner=1/Math.sqrt(3)
export const fullVolume=pi*pi/6-Math.sqrt(3)*pi/16
const primitive=(x:number)=>(Math.atan(x)+x/(1+x*x))/2
export function horn(x:number){
  const linear=x<=corner,r=linear?3*Math.sqrt(3)*x/4:1/(1+x*x)
  const v=linear?pi*r*r*x/3:Math.sqrt(3)*pi/16+pi*(primitive(x)-primitive(corner))
  return {linear,r,v,area:pi*r*r,left:fullVolume-v}
}
export function reduceSlope(x:number){
  return {z:2-x,p:x*x/(2-x),y:11-x*x/2-2*x-4*Math.log(x-2)}
}
export function partialSeries(x:number,n:number){
  let sum=0
  for(let i=n;i>=1;i--)sum=(sum+(i+1)/4)*x/2
  const target=1/(2-x)**2-.25
  return {target,sum,error:target-sum}
}
export const density=(x:number,y:number)=>y/(1+x*x+y*y)**1.5
export const stripMass=(x:number)=>1/Math.sqrt(1+x*x)-1/Math.sqrt(2+x*x)
export const rectMass=(x:number)=>Math.asinh(x)-Math.asinh(x/Math.SQRT2)
