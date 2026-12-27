import {logGamma} from './stat'

// Direct tails for the t and F diagrams. The incomplete beta fraction uses
// DLMF 8.17.22–23 and the symmetry relation 8.17.4. Use the small argument
// supplied by the caller to avoid losing significant digits near one.
function betaPart(x:number,a:number,b:number){
  if(x===0)return 0
  const scale=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log1p(-x))/a
  const guard=(v:number)=>Math.abs(v)>1e-280?v:v<0?-1e-280:1e-280
  let c=1,d=1/guard(1-x*(a+b)/(a+1)),value=d
  const add=(coef:number)=>{
    c=guard(1+coef/c)
    d=1/guard(1+coef*d)
    const part=c*d
    value*=part
    return part
  }
  for(let m=1;m<=5000;m++){
    const h=a+2*m
    const even=add(m*(b-m)*x/((h-1)*h))
    const odd=add(-(a+m)*(a+b+m)*x/(h*(h+1)))
    if(Math.max(Math.abs(even-1),Math.abs(odd-1))<2e-15)
      return Math.max(0,Math.min(1,scale*value))
  }
  throw Error('不完全 Beta 函数未收敛')
}
function betaRatio(x:number,complement:number,a:number,b:number,upper:boolean){
  if(x<=(a+1)/(a+b+2)){
    const low=betaPart(x,a,b)
    return upper?1-low:low
  }
  const high=betaPart(complement,b,a)
  return upper?high:1-high
}
export function studentCDF(x:number,df:number,upper=false){
  if(!(df>0&&Number.isFinite(df))||Number.isNaN(x))return NaN
  if(x===0)return .5
  const u=x*x/df
  const mass=.5*betaRatio(1/(1+u),1/(1+1/u),df/2,.5,false)
  return (x>0)===upper?mass:1-mass
}
export function fisherCDF(x:number,n:number,m:number,upper=false){
  if(!(n>0&&m>0&&Number.isFinite(n+m))||Number.isNaN(x))return NaN
  if(x<=0)return upper?1:0
  const t=x*n/m
  return betaRatio(1/(1+1/t),1/(1+t),n/2,m/2,upper)
}
export function studentDensity(x:number,n:number){
  return Math.exp(logGamma((n+1)/2)-logGamma(n/2)-.5*Math.log(Math.PI*n)-(n+1)*Math.log1p(x*x/n)/2)
}
export function fisherDensity(x:number,n:number,m:number){
  if(x<0)return 0
  if(x===0)return n<2?Infinity:n===2?1:0
  const a=n/2,b=m/2
  return Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(n/m)+(a-1)*Math.log(x)-(a+b)*Math.log1p(x*n/m))
}
export function chiDensity(x:number,n:number){
  if(x<0)return 0
  if(x===0)return n<2?Infinity:n===2?.5:0
  return Math.exp((n/2-1)*Math.log(x)-x/2-n/2*Math.LN2-logGamma(n/2))
}
function inverseTail(p:number,tail:(value:number)=>number){
  let hi=1,lo=0
  while(tail(hi)>p&&Number.isFinite(hi))hi*=2
  for(let i=0;i<110;i++){
    const x=lo+(hi-lo)/2
    if(tail(x)>p)lo=x
    else hi=x
  }
  return lo+(hi-lo)/2
}
// Quantiles here take lower cumulative probabilities. The displayed upper-tail
// subscript alpha means that this function should be called with 1-alpha.
export function studentQuantile(p:number,n:number){
  if(!(p>0&&p<1&&n>0&&Number.isFinite(n)))return NaN
  if(p===.5)return 0
  return (p<.5?-1:1)*inverseTail(Math.min(p,1-p),x=>studentCDF(x,n,true))
}
export function fisherQuantile(p:number,n:number,m:number){
  if(!(p>0&&p<1&&n>0&&m>0&&Number.isFinite(n+m)))return NaN
  if(p<.5)return 1/inverseTail(p,x=>fisherCDF(x,m,n,true))
  return inverseTail(1-p,x=>fisherCDF(x,n,m,true))
}
