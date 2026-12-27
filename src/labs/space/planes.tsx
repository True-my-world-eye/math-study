import {scene,stroke,surface,pin,axis,blend,type Vec} from './scene'
import {Rat} from '../matrix'
import {arc,tex as r} from '../common'
import {mint,gold} from '../Graphs'
import type {SpaceModel} from './types'

export function ranks(t:number,b:number){
  return {rank:t?3:2,aug:t||b?3:2,solution:t?'唯一解':b?'无解':'无穷多解',at:t?b/t:undefined}
}
type Pair=[number,number]
export function planeVertices(t:number,b:number,r:number):Vec[]{
  let poly:Pair[]=[[-r,-r],[r,-r],[r,r],[-r,r]]
  const z=([x,y]:Pair)=>x+t*y-b
  for(const direction of [-1,1]){
    const cut:Pair[]=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],c=poly[(i+1)%poly.length]
      const za=direction*z(a)-r,zc=direction*z(c)-r
      if(za<=0)cut.push(a)
      if(za*zc<0){
        const s=za/(za-zc)
        cut.push([a[0]+s*(c[0]-a[0]),a[1]+s*(c[1]-a[1])])
      }
    }
    poly=cut
  }
  return poly.map(p=>[...p,z(p)])
}
function drawing(t:number,b:number,onlyLine:boolean){
  const s=scene()
  const {at}=ranks(t,b)
  const l=Math.max(1.5,Math.abs(at??0)*1.38)
  const v=(n:number)=>l*(2*n-1)
  if(!onlyLine){
    surface(s,'jade',(i,j)=>[v(i),v(i),v(j)],{u:6,v:6,uLines:1,vLines:1,glass:true,alpha:.35})
    surface(s,'sky',(i,j)=>[v(i),v(j),v(j)],{u:6,v:6,uLines:1,vLines:1,glass:true,alpha:.38})
  }
  const corners=planeVertices(t,b,l)
  for(let i=2;i<corners.length;i++){
    const a=corners[0],p=corners[i-1],q=corners[i]
    surface(s,'sand',(u,v)=>blend(a,blend(p,q,v),u),{glass:true,rim:false})
  }
  stroke(s,[...corners,corners[0]],'sand',2)
  const limit=1.24*l
  stroke(s,[[-limit,-limit,-limit],[limit,limit,limit]],'ink',2.3)
  if(at!==undefined)pin(s,[at,at,at],'rose','P',5.5)
  else if(b===0)stroke(s,[[-l,-l,-l],[l,l,l]],'rose',4)
  axis(s,[-l,0,0],[limit,0,0],'x')
  axis(s,[0,-l,0],[0,limit,0],'y')
  axis(s,[0,0,-l],[0,0,limit],'z')
  s.extent=[[-limit,-limit,-limit],[limit,limit,limit],[limit,0,0],[0,limit,0],[0,0,limit]]
  for(const i of [-l,l])for(const j of [-l,l])for(const h of [-l,l])s.extent.push([i,j,h])
  return s
}
function chart(t:number,b:number){
  const {at}=ranks(t,b)
  const length=Math.max(1.5,Math.abs(at??0)*1.25)
  const top=Math.max(1.25,Math.abs(t)*length)
  const X=(n:number)=>258+198*n/length,Y=(n:number)=>115-90*n/top
  return <svg className="space-chart" viewBox="0 0 516 230" role="img" aria-label="横轴为交线参数 s，比较 ts 与常数 b">
    <g stroke="var(--axis)" strokeWidth={1.45}>
      <path d="M30 115H484 M258 9V220"/>
      {arc(-length,length,8).map(n=><path key={n} d={'M'+X(n)+' 110v10'}/>)}
    </g>
    <path d={'M60 '+Y(-length*t)+' L456 '+Y(length*t)} stroke={mint} strokeWidth={3.5}/>
    <path d={'M53 '+Y(b)+'H460'} stroke={gold} strokeWidth={3.7} strokeDasharray="10 5"/>
    <text x="490" y="122" fill="var(--muted)">s</text>
    <text x="28" y={Y(b)+6} fill={gold}>b</text>
    <text x="465" y={Y(t*length)+(t<=0?19:-6)} fill={mint}>ts</text>
    {at!==undefined&&<circle cx={X(at)} cy={Y(b)} fill="var(--red)" r={7} stroke="var(--plot-bg)" strokeWidth="2"/>}
  </svg>
}
const coef=(t:number)=>t===0?'':(t<0?'-':'+')+(Math.abs(t)===1?'':Math.abs(t))+'y'
export const planes:SpaceModel={
  title:'三张平面的公共点',caption:'沿交线 x = y = z = s，检查 ts 与 b 能否相等',angle:[47,28],
  task:'前两个方程 x = y 和 y = z 确定一条直线。改变第三个方程，看金色平面与这条线相交、平行还是包含它。',
  fields:[['t','第三行的参数',-2,2,.25,1.25],['b','第三行的常数',-1,1,.25,.75]],
  modes:[['all','三个平面'],['line','保留交线']],initial:'all',
  examples:[['唯一解',[1.25,.75]],['平行无解',[0,1]],['包含整条交线',[0,0]],['解在远处',[.25,-1]]],
  evaluate([t,b],mode){
    const {rank,aug,solution}=ranks(t,b)
    const s=t?new Rat(BigInt(4*b),BigInt(4*t)):undefined
    const show=s?.tex()
    const desc=t?'金色平面只截到交线上的一个点，三个坐标都等于 $'+show+'$。':
      b?'第三张平面与交线平行且分离，没有公共点。':'整条交线包含在金色平面中，每个点都是解。'
    const answer=t?r`x=y=z=\frac b t=`+show:b?'0='+b+r`\ \text{出现矛盾}`:r`(x,y,z)=s(1,1,1),\ s\in\mathbb R`
    return {
      scene:drawing(t,b,mode==='line'),trace:chart(t,b),reading:desc,
      formula:'x=y=z'+r`\quad x`+coef(t)+'-z='+b,
      line:r`ts=b\quad\Longrightarrow\quad `+answer,
      values:[['系数矩阵的秩',rank,mint],['增广矩阵的秩',aug,gold],['解的个数',solution],['交线参数 s',s?s.text():b?'无取值':'任意实数']],
      why:r`先把前两个方程的全部解记成 $(s,s,s)$，只剩一个参数。把它代入第三行 $x+ty-z=b$，得到 $ts=b$。当 $t\ne0$ 时，整个方程组唯一确定 $s$。`+'\n'+
        r`当 $t=0$，第三行左端变成前两行左端之和 $(x-y)+(y-z)$，因此系数矩阵只有两行独立。若 $b=0$，常数项也相容。若 $b\ne0$，增广列多出一个主元。`,
      note:'三维图只截取各平面的一部分。右侧小图把交线上的方程画成两条直线，交点给出 s。重合时，虚实两线在同一位置。'
    }
  }
}
