// Regularized gamma: direct series to the left of a+1, continued fraction in the right tail.
// Direct upper tails avoid subtracting nearly equal values in small probability calculations.
export function logGamma(z:number):number {
  if(!(z>0))return NaN
  const c=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,
    12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7]
  if(z<.5)return Math.log(Math.PI/Math.sin(Math.PI*z))-logGamma(1-z)
  z--
  const v=c.reduce((a,q,i)=>a+q/(z+i+1),.9999999999998099)
  const t=z+7.5
  return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(v)
}
export function gammaRatio(a:number,x:number,upper=false) {
  if(!(a>0&&x>=0))return NaN
  if(x===0)return upper?1:0
  if(x===Infinity)return upper?0:1
  const exp=Math.exp(a*Math.log(x)-x-logGamma(a))
  if(x<a+1){
    let t=1/a,sum=t
    for(let i=1;i<10000;i++){
      t*=x/(a+i);sum+=t
      if(t<sum*2e-16)break
    }
    const p=Math.min(1,sum*exp)
    return upper?1-p:p
  }
  const tiny=1e-290
  let b=x+1-a,d=1/b,c=1/tiny,v=d
  for(let i=1;i<10000;i++){
    const n=i*(a-i);b+=2
    d=b+n*d;c=b+n/c
    if(Math.abs(c)<tiny)c=tiny
    if(Math.abs(d)<tiny)d=tiny
    d=1/d
    const r=d*c
    v*=r
    if(Math.abs(r-1)<1e-15)break
  }
  const q=Math.min(1,exp*v)
  return upper?q:1-q
}
export const normalCDF=(z:number)=>z>0?1-.5*gammaRatio(.5,z*z/2,true):.5*gammaRatio(.5,z*z/2,true)
export const normalRange=(a:number,b:number)=>b<=a?0:Math.max(0,a>0?normalCDF(-a)-normalCDF(-b):normalCDF(b)-normalCDF(a))
export const chiCDF=(v:number,df:number,upper=false)=>gammaRatio(df/2,Math.max(v,0)/2,upper)
const invert=(p:number,cdf:(v:number)=>number,l:number,r:number)=>{
  if(!(p>0&&p<1))return NaN
  for(let i=0;i<100;i++){
    const m=(l+r)/2
    if(cdf(m)<p)l=m
    else r=m
  }
  return (l+r)/2
}
export const normalQuantile=(p:number)=>p===.5?0:invert(p,normalCDF,-30,30)
export const chiQuantile=(p:number,df:number)=>invert(p,x=>chiCDF(x,df),0,Math.max(120,df*3))
export function choose(n:number,k:number){
  if(!Number.isInteger(k)||!Number.isInteger(n)||k<0||k>n)return 0
  let v=1
  k=Math.min(k,n-k)
  for(let j=1;j<=k;j++)v*= (n-k+j)/j
  return v<=Number.MAX_SAFE_INTEGER?Math.round(v):v
}
export function binomial(n:number,p:number,k:number){
  if(k<0||k>n||!Number.isInteger(k))return 0
  if(p===0||p===1)return Number(k===n*p)
  return Math.exp(logGamma(n+1)-logGamma(k+1)-logGamma(n-k+1)+k*Math.log(p)+(n-k)*Math.log1p(-p))
}
export function binomialRange(n:number,p:number,l:number,r:number){
  let sum=0
  for(let k=Math.max(0,l);k<=Math.min(n,r);k++)sum+=binomial(n,p,k)
  return Math.min(1,sum)
}
export function poisson(lambda:number,k:number){
  if(k<0||!Number.isInteger(k))return 0
  return lambda===0?Number(k===0):Math.exp(k*Math.log(lambda)-lambda-logGamma(k+1))
}
