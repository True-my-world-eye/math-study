import {compileFunction,numberValue} from '../core/numeric'
import {ensure,format,list} from './common'

export type CurveFn=(x:number)=>number
export function bounded(s:string,name:string,min=-1e6,max=1e6,integer=false){
  const v=numberValue(s)
  ensure(v!==undefined,name+' 无法解析，请检查括号、分母和函数定义域。')
  ensure(!integer||Number.isInteger(v),name+' 请填写整数。')
  ensure(v>=min&&v<=max,name+' 取值范围为 '+min+' 至 '+max+'。')
  return v
}
export function expression(s:string){
  const f=compileFunction(s)
  ensure(f!==undefined,'函数无法解析。请用 x 作变量，给函数参数加括号，分母含有乘积时请加括号。')
  return f
}
function checked(f:CurveFn,x:number){
  const v=f(x)
  ensure(Number.isFinite(v),'在 x ≈ '+format(x,10)+' 处遇到无定义或过大的函数值。请检查区间与间断点。')
  return v
}

export function derivative(f:CurveFn,x:number){
  const y=f(x)
  const h=Math.max(1,Math.abs(x))*1e-5
  const value=(t:number)=>[f(x-t),f(x+t)]
  const [a,b]=value(h),[c,d]=value(h/4)
  const left=(y-c)/(h/4),right=(d-y)/(h/4)
  const coarse=(b-a)/(2*h),fine=(d-c)/(h/2)
  const estimate=(16*fine-coarse)/15
  const scale=Math.max(1,Math.abs(estimate),Math.abs(left),Math.abs(right))
  const cancellation=Number.EPSILON*Math.max(Math.abs(y),Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d))/h
  // A smooth, sharply curved vertex can have visibly different one-sided secants.
  // Extrapolate each side independently. A corner retains its jump as the step shrinks.
  const extrapolatedLeft=(4*left-(y-a)/h)/3,extrapolatedRight=(4*right-(b-y)/h)/3
  const valid=Number.isFinite(y)&&Number.isFinite(estimate)&&
    Math.abs(extrapolatedRight-extrapolatedLeft)<1e-6*scale+32*cancellation&&
    Math.abs(fine-coarse)<.0001*scale&&cancellation<1e-5*scale
  return {y,h:h/4,left,right,estimate:valid?estimate:undefined}
}
export function limitRows(f:CurveFn,x:number){
  return list(9).map(i=>{
    const h=10**-i
    return {h,left:f(x-h),right:f(x+h)}
  })
}
function simpson(f:CurveFn,a:number,b:number,n:number){
  const h=(b-a)/n
  let sum=checked(f,a)+checked(f,b)
  for(let j=1;j<n;j++)sum+=(j%2?4:2)*checked(f,a+j*h)
  return sum*h/3
}
// Cross-check on a disjoint grid to discourage mistaken convergence on oscillatory integrands.
function gauss2(f:CurveFn,a:number,b:number,n:number){
  const h=(b-a)/n,offset=h/(2*Math.sqrt(3))
  let sum=0
  for(let i=0;i<n;i++){
    const mid=a+(i+.5)*h
    sum+=checked(f,mid-offset)+checked(f,mid+offset)
  }
  return sum*h/2
}
export function integrate(f:CurveFn,a:number,b:number,n:number){
  ensure(Number.isInteger(n)&&n>=2&&n<=2048&&n%2===0,'辛普森公式要求偶数等分，请给出 2 至 2048 之间的偶数。')
  ensure(Math.abs(b-a)>1e-10,'请给出两个不同的积分端点。')
  const u=simpson(f,a,b,n),v=simpson(f,a,b,2*n),w=simpson(f,a,b,4*n)
  const other=gauss2(f,a,b,2*n+1)
  const difference=Math.abs(w-v),estimate=difference/15
  const scale=Math.max(1,Math.abs(w))
  const stable=Math.abs(w-other)<=1e-6*scale&&difference<=1e-5*scale&&difference<=Math.abs(v-u)*.6+1e-11*scale
  return {u,v,w,other,estimate,stable}
}
export function bisect(f:CurveFn,a:number,b:number,n=35){
  ensure(b>a,'请保证右端点大于左端点。')
  ensure(Number.isInteger(n)&&n>=1&&n<=60,'迭代次数请填写 1 到 60 的整数。')
  let left=checked(f,a)
  const right=checked(f,b)
  const steps:{a:number,b:number,x:number,y:number}[]=[]
  if(left===0||right===0){
    const x=left===0?a:b
    return {x,y:0,width:0,steps,good:true}
  }
  ensure(Math.sign(left)!==Math.sign(right),'两端函数值同号。不能据此断言无根，请缩小区间，找一个连续且两端变号的区间。')
  for(let j=0;j<n;j++){
    const x=a+(b-a)/2
    if(x===a||x===b)break
    const y=checked(f,x)
    steps.push({a,b,x,y})
    if(y===0){a=b=x;break}
    if(Math.sign(left)===Math.sign(y)){a=x;left=y}
    else b=x
  }
  const x=a+(b-a)/2,y=checked(f,x),width=b-a
  const good=Math.abs(y)<=1e-7
  return {x,y,width,steps,good}
}
export function sampleData(input:string){
  const fields=input.trim().normalize('NFKC').split(/[\s,;、]+/)
  ensure(fields.length>=2&&fields.length<=500,'请输入 2 到 500 项观测数据。')
  const data=fields.map((s,j)=>bounded(s,'第 '+(j+1)+' 项',-1e10,1e10)).sort((a,b)=>a-b)
  const n=fields.length
  let mean=0,m2=0
  data.forEach((x,i)=>{const d=x-mean;mean+=d/(i+1);m2+=d*(x-mean)})
  const median=(data[Math.floor(n/2)]+data[Math.floor((n-1)/2)])/2
  return {data,n,mean,m2,variance:m2/(n-1),population:m2/n,median}
}
