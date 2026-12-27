export function remainders(x:number){
  if(x===0)return {a:1,b:-.5,sum:.5}
  // Integral of exp(t²) by its series on [-.6,.6].
  let integral=x,power=x
  for(let k=1;k<=14;k++){
    power*=x*x/k
    integral+=power/(2*k+1)
  }
  const a=integral/Math.expm1(x),b=1/Math.expm1(x)-1/Math.sin(x)
  return {a,b,sum:a+b}
}
export const jumpA=(1/Math.E-Math.E)/Math.PI
export const branch=(a:number,x:number,side:number)=>x===0?
  side*a*Math.PI/2+Math.exp(side):a*Math.atan(1/x)+Math.exp(Math.log1p(Math.abs(x))/x)
export function splitSeries(x:number,n:number){
  let geometric=0,power=0
  for(let k=1;k<=n;k++){
    geometric+=Math.exp(-k*x)
    power+=x**(k+1)/(k*(k+1))
  }
  const exact=x===1?1:x+(1-x)*Math.log1p(-x)
  return {geometric,power,exact}
}
export function rational(x:number){
  return {value:x*Math.abs(x)/(1+x),second:x===0?null:Math.sign(x)*2/(1+x)**3}
}
export function valleySide(x:number,y:number){
  return 2*Math.log(Math.abs(x))+((x-1)**2+y**2)/(2*x*x)
}
export function nearest(t:number){
  const u=Math.atan2(Math.SQRT2,4)+t
  const X=9*Math.cos(u)/Math.SQRT2,Y=9*Math.sin(u)/Math.SQRT2
  return {X,Y,x:X-2,y:Y/Math.SQRT2-.5,z:39-4*X-Math.SQRT2*Y}
}
const primitive=(x:number)=>x**3/3-x*x-3*x
export function surface(x:number){
  const u=Math.sqrt(x)
  return {radius:u*(x-3)/3,speed:(x+1)/(2*u),length:x*u/3+u-14/3,area:Math.PI/3*(primitive(x)-primitive(4))}
}
export function angular(r:number,a:number){
  const u=r*r,s=Math.sin(2*a)
  return {weight:r**3*Math.cos(2*a)*Math.exp(u*(1+s)),inside:r/2*(Math.exp(u*(1+s))-Math.exp(u)),area:Math.expm1(u)**2/8}
}
export function disk(r:number){
  const height=4-r*r
  return {height,value:Math.PI*r*r*(4-r*r/2)}
}
export function normal(x:number){
  const y=1+x**6/3,m=-1/(2*x**5)
  return {y,m,intercept:y-m*x}
}
export function action(s:number,t:number,k:number){
  const multiple=2**k
  return {s,t:t*multiple,norm:Math.hypot(s,t*multiple)}
}
export function leaf(theta:number){
  const u=theta>=Math.PI/4?0:Math.cos(2*theta)
  return {r:Math.sqrt(u),height:Math.sin(2*theta)*u*u/8,value:(1-u**3)/48}
}
