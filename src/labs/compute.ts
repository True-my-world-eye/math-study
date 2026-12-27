import {bounded} from './numerics'
import {ensure,format,tex as r,type Findings} from './common'
export type Parameter=[label:string,value:number,lower?:number,upper?:number,integer?:boolean]
export type Model={
  formula:string,task:string,fields:Parameter[],choices:[string,number[]][],solve:(...v:number[])=>Findings
}
export const positive=(s:string,x:number,max=1000):Parameter=>[s,x,1e-6,max]
export const count=(s:string,x:number,max=100,min=0):Parameter=>[s,x,min,max,true]
export const prob=(s:string,x:number):Parameter=>[s,x,0,1]
export const f=(v:number)=>format(v,7)
export const sign=(v:number)=>v>=0?'+'+f(v):f(v)
export const par=(v:number)=>v<0?'('+f(v)+')':f(v)
export const vector=(...vs:number[])=>'('+vs.map(f).join(', ')+')'
export const sortedPair=(a:number,b:number)=>a<=b?vector(a,b):vector(b,a)
export function runModel(model:Model,fields:string[]){
  const v=model.fields.map(([label,,l=-1000,h=1000,integer],i)=>{
    const x=bounded(fields[i],label.replaceAll('$',''),l,h,integer)
    ensure(x===0||Math.abs(x)>=1e-9,'为了避免精度损失，请使用 0 或绝对值不低于 10⁻⁹ 的数。')
    return x
  })
  const result=model.solve(...v)
  const finite=(x:unknown)=>typeof x==='number'?Number.isFinite(x):!/(?:NaN|Infinity|undefined|无法计算)/.test(String(x))
  ensure(result.values.every(([,v])=>finite(v))&&finite(result.why)&&(!result.table||result.table.rows.flat().every(finite)),'参数导致数值超出可用范围，请调整输入。')
  return result
}
export function discriminant(d:number,scale:number){
  return Math.abs(d)<=2e-13*scale?0:d
}
export const zeros=(a:number,b:number,c:number)=>{
  const d=discriminant(b*b-4*a*c,b*b+Math.abs(4*a*c))
  if(d===0)return [-b/(2*a)]
  if(d<0)return []
  // Compute one root without catastrophic cancellation, obtain the other by its product.
  const q=-.5*(b+(b>=0?1:-1)*Math.sqrt(d))
  return [q/a,c/q].sort((u,v)=>u-v)
}
export const sequence=(eco:boolean):Model=>({
  formula:r`x_{k+1}=ax_k+b,\quad x_k=a^k(x_0-x_*)+x_*,\quad x_*=\frac{b}{1-a}\;(a\ne1)`,
  task:eco?'已知初始产量和每一期的调整系数，观察长期均衡与短期波动。':'把数列减去不动点，原递推就变成等比递推。比较负公比与正公比。',
  fields:[['初值 x₀',eco?30:3],['系数 a',eco?-.6:.5,-10,10],['常数 b',eco?40:1],count('期数 n',10,60)],
  choices:[['递减振荡',[3,-.7,1,12]],['等差数列',[2,1,3,6]],['二周期',[1,-1,3,9]],['初值恰好固定',[2,2,-2,7]]],
  solve:(x,a,b,n)=>{
    const eq=a!==1?b/(1-a):undefined
    const isConstant=a===1?b===0:x===eq
    const limit=isConstant?x:Math.abs(a)<1?eq:undefined
    const reason=isConstant?'初值已经满足递推不变。':a===1?'每次加上相同的非零常数，数列发散。':Math.abs(a)<1?
      a<0?'数列在不动点两侧来回变化，偏差逐渐减小。':a===0?'从第一项更新开始，数列恒为 b。':'各项与不动点的距离按等比方式缩小。':
      a===-1?'偏差只改变符号，数列在两个不同的数之间交替。':'偏差的绝对值按大于 1 的倍数增长，数列没有有限极限。'
    let y=x
    const rows=[[0,x]]
    for(let k=1;k<=n;k++){y=a*y+b;rows.push([k,y])}
    return {values:[['第 n 期',y],['不动点',eq??(b===0?'任意实数':'不存在')],['有限极限',limit??'不存在']],
      table:{head:['期数 k','第 k 期的值'],rows},
      why:(a===1?r`当 $a=1$，直接得到 $x_n=x_0+nb$。`:r`令 $x_*=a x_*+b$，解得 $x_*=$ `+f(eq!)+r`。两式相减，$x_{k+1}-x_*=a(x_k-x_*)$。`)+reason}
  }
})
