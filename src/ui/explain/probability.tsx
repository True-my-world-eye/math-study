import {Chart,Stroke,Area,plane,f,seq,blue,green,muted,gold} from './model'
import {normalCDF} from '../../labs/stat'
export {normalCDF,normalRange,normalQuantile,chiCDF,chiQuantile,choose,binomial,binomialRange,poisson} from '../../labs/stat'
export {studentCDF,fisherCDF,studentDensity,fisherDensity,studentQuantile,fisherQuantile,chiDensity} from '../../labs/tails'
export const pdf=(x:number)=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)
export const twoSide=(z:number)=>2*normalCDF(-Math.abs(z))
export const probability=(p:number,k=5)=>{
  const s=p.toFixed(k)
  if(p>0&&+s===0)return '<'+(10**-k).toFixed(k)
  if(p<1&&+s===1)return '>'+(1-10**-k).toFixed(k)
  return f(p,k)
}
export function Bars({values,active=-1,first=0,other,cap}:{values:number[],active?:number,first?:number,other?:number[],cap?:number}){
  const max=cap??Math.max(.01,...values,...(other??[])),n=values.length
  const p=plane(first-.5,first+n-.5,0,1.06*max)
  const t=p.X(1)-p.X(0),w=other?.34*t:.65*t
  const xt=seq(n,first).filter(k=>k%Math.max(1,Math.ceil(n/11))===0)
  return <Chart p={p} x={xt} y={[0,+max.toFixed(2)].filter((a,i)=>a||!i)} names={['k','概率']} axes={false}>
    {values.map((v,i)=><g key={i}>
      <rect x={p.X(first+i)-(other?w+.4:w/2)} y={p.Y(v)} width={w} height={p.Y(0)-p.Y(v)} rx={1.5} fill={first+i===active?gold:green} opacity=".85"/>
      {other&&<rect x={p.X(first+i)+.4} y={p.Y(other[i])} width={w} height={p.Y(0)-p.Y(other[i])} rx={1.5} fill={blue} opacity=".79"/>}
    </g>)}
  </Chart>
}
export function Bell({density=pdf,refCurve,a=-4,b=4,cap=.44,ticks=[-3,-2,-1,0,1,2,3],shade=[],marks=[]}:{
  density?:(x:number)=>number,refCurve?:(x:number)=>number,a?:number,b?:number,cap?:number,ticks?:number[],shade?:[number,number][],marks?:number[]
}){
  const p=plane(a,b,0,cap)
  return <Chart p={p} x={ticks.filter(t=>a<=t&&t<=b)} names={['','密度']}>
    {shade.map(([l,u],i)=>u>a&&l<b&&l<u?<Area key={i} p={p} a={Math.max(a,l)} b={Math.min(b,u)} top={density} opacity={.4} color={gold}/>:null)}
    {refCurve&&<Stroke pts={p.graph(refCurve,a,b,192)} color={blue} width={1.8} dash/>}
    <Stroke pts={p.graph(density,a,b,192)}/>
    {marks.map((x,i)=><Stroke key={i} pts={[p.at(x,0),p.at(x,cap*.92)]} color={i?muted:gold} dash={!!i} width={1.7}/>)}
  </Chart>
}
