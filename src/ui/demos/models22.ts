export function decays(x:number){
  const tail=Math.exp(1-Math.sqrt(x))
  return {tail,y:2*x+tail}
}
export function smallStep(x:number,slope:number){
  const a=x===0?1:Math.expm1(x*x)/(x*x),b=x===0?1:(Math.sin(x)/x)**2
  return {a,b,limit:slope*(a-3*b)}
}
export function arcLength(x:number){
  return {height:x*x/4-Math.log(x)/2,slope:(x-1/x)/2,speed:(x+1/x)/2,distance:(x*x-1)/4+Math.log(x)/2}
}
export function meanValue(c:number,h:number){
  const ratio=c/3+h*h/5
  return {f:(x:number)=>c*x*x+x**4,average:h*h*ratio,ratio}
}
export const saddleValue=(x:number,y:number)=>(x*x+y*y)*Math.exp(-x-y)
export function sections(s:number){
  const base=saddleValue(1,1)
  return {along:saddleValue(1+s,1+s)-base,across:saddleValue(1+s,1-s)-base}
}
export function oddSeries(x:number,n:number){
  let left=0,right=0
  for(let j=0;j<n;j++){
    left+=(-x*x)**j/(2*j+1)
    right+=(x*x/4)**j/(2*j+1)
  }
  return {left,right,total:left+right,target:x===0?2:(Math.atan(x)+2*Math.atanh(x/2))/x}
}
export function squareValue(a:number,b:number,c:number){
  const t=a+2*b+3*c
  return {t,f:t*t,distance:Math.abs(t)/Math.sqrt(14)}
}
export function expEstimate(t:number,y:number){
  const sum=1+2+3+(4+y)/2,n=5,best=sum/n
  return {best,sum,ratio:Math.exp(n*Math.log(best/t)+sum*(1/best-1/t))}
}
