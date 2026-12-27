import {format,tex as r} from '../common'
import {scene,stroke,pin,surface,axis,type Vec} from './scene'
import {gold,blue,mint} from '../Graphs'
import type {SpaceModel} from './types'

type Interval=[lo:number,hi:number]
const bounds=(t:number,vert:boolean,prob:boolean):Interval=>!prob?[0,1-t]:vert?[0,t]:[t,1]
const height=(x:number,y:number,prob:boolean)=>prob?3*x:2-x-2*y
export function prismSection(t:number,vert:boolean,prob:boolean,k=1){
  const [lo,hi]=bounds(t,vert,prob)
  const top=(u:number)=>Math.max(0,vert?height(t,u,prob):height(u,t,prob))
  const part=(x:number)=>(x-lo)*(top(lo)+top(x))/2
  const area=part(hi),stop=Math.min(hi,Math.max(lo,k)),included=part(stop)
  return {lo,hi,area,included,conditional:area>0?included/area:undefined,stop,top}
}
function picture(t:number,vert:boolean,prob:boolean,k:number){
  const s=scene()
  const zScale=prob?3:2
  function at(w:number,u:number,h=1):Vec{
    const x=vert?w:u,y=vert?u:w
    return [x,y,h*Math.max(0,height(x,y,prob))/zScale]
  }
  const outer=(w:number,ratio:number,level=1)=>{
    const [a,b]=bounds(w,vert,prob)
    return at(w,a+(b-a)*ratio,level)
  }
  const sec=prismSection(t,vert,prob,k)
  const range=(p:number)=>t+(1-t)*p
  if(t<1){
    const n=Math.max(1,Math.ceil(12*(1-t)))
    surface(s,'jade',(u,v)=>outer(range(u),v),{u:n,v:12,uLines:1,vLines:1})
    surface(s,'jade',(u,v)=>outer(range(u),v,0),{u:n,v:6,uLines:2,vLines:1})
    for(const j of [0,1]){
      surface(s,'jade',(u,v)=>outer(range(u),j,v),{u:n,v:6,uLines:1,vLines:1})
    }
    surface(s,'jade',(u,v)=>outer(1,u,v),{u:10,v:8,uLines:1,vLines:1})
  }
  const strip=(a:number,b:number,included:boolean)=>{
    if(b>a)surface(s,included?'sand':'sky',(u,v)=>at(t,a+u*(b-a),v),{u:8,v:4,uLines:1,alpha:.47})
  }
  strip(sec.lo,sec.stop,true);strip(sec.stop,sec.hi,false)
  const ring=(w:number):Vec[]=>[outer(w,0,0),outer(w,1,0),outer(w,1),outer(w,0),outer(w,0,0)]
  stroke(s,ring(0),'jade',1.4,{alpha:.55,dash:true})
  stroke(s,ring(t),'sand',2.1,{through:true})
  if(prob&&k>=sec.lo&&k<=sec.hi){
    stroke(s,[at(t,k,0),at(t,k)],'ink',2.3,{through:true})
    pin(s,at(t,k),'rose')
  }
  for(const j of [0,1])for(const z of [0,1]){
    stroke(s,[outer(0,j,z),outer(t,j,z)],'jade',1.15,{alpha:.57,dash:true})
  }
  const origin:Vec=[0,0,0]
  axis(s,origin,[1.24,0,0],'x')
  axis(s,origin,[0,1.24,0],'y')
  axis(s,origin,[0,0,1.24],prob?'f':'z')
  s.extent=[[1.24,0,0],[0,1.24,0],[0,0,1.24],...ring(0),...ring(1)]
  return s
}
const num=(n:number)=>format(Math.abs(n)<1e-9?0:n,6)
function chart(t:number,vert:boolean,prob:boolean,k:number){
  const {lo,hi,top,stop}=prismSection(t,vert,prob,k)
  const px=(x:number)=>50+150*x,py=(y:number)=>184-150*y
  const pos=(v:number)=>vert?px(t)+' '+py(v):px(v)+' '+py(t)
  const tx=(u:number)=>324+200*u,ty=(v:number)=>184-142*v/(prob?3:2)
  const pane=(a:number,b:number,c:string)=>b>a&&<path d={'M'+tx(a)+' 184V'+ty(top(a))+'L'+tx(b)+' '+ty(top(b))+'V184Z'}
    stroke={c} strokeWidth={2.5} fill={c} fillOpacity={.22}/>
  return <svg viewBox="0 0 585 215" className="space-chart" role="img" aria-label="左侧平面区域内拖动切片，右侧为截面高度和面积">
    <path d={prob?'M50 184H200V34Z':'M50 184H200L50 34Z'} stroke={mint} strokeWidth="2.3" fill={mint} fillOpacity=".12"/>
    <path d="M50 20V184H222M324 20V184H545" stroke="var(--axis)" strokeWidth="1.5" fill="none"/>
    <path d={'M'+pos(lo)+'L'+pos(hi)} stroke={gold} strokeWidth={5} strokeLinecap="round"/>
    <path d="M269 17V195" stroke="var(--line2)" strokeWidth={1.5}/>
    {pane(lo,stop,gold)}{pane(stop,hi,blue)}
    {prob&&<path d={'M'+tx(k)+' 184V30'} stroke="var(--red)" strokeDasharray="5 4" strokeWidth="2"/>}
    <g fill="var(--muted)" textAnchor="middle">
      <text x="33" y="28">y</text><text x="235" y="191">x</text>
      <text x="304" y="28">{prob?'f':'z'}</text><text x="557" y="191">{vert?'y':'x'}</text>
      <text x="34" y="205">0</text><text x="200" y="205">1</text>
      <text x="317" y="205">0</text><text x="524" y="205">1</text>
    </g>
  </svg>
}
function common(t:number,vert:boolean,prob:boolean,k=1){
  const section=prismSection(t,vert,prob,k)
  const fixed=vert?'x':'y',vary=vert?'y':'x'
  const lower=r`\int_{`+num(section.lo)+'}^{'+num(section.hi)+'}'
  const integrand=prob?vert?'3('+num(t)+')':'3x':vert?'(2-'+num(t)+'-2y)':'(2-x-2('+num(t)+'))'
  return {
    section,fixed,vary,formula:lower+integrand+r`\,\mathrm d`+vary+'='+num(section.area),
    scene:picture(t,vert,prob,k),trace:chart(t,vert,prob,k),
    drag:(u:number,v:number)=>{
      if(u*585>269)return prob?[t,(585*u-324)/200]:[]
      const x=(585*u-50)/150,y=(184-v*215)/150
      return prob?(vert?[x,y]:[y,x]):[vert?x:y]
    }
  }
}
export const slices:SpaceModel={
  title:'每一条切片的面积',caption:'在底面图上移动切片，右侧画出对应截面',angle:[-43,59],
  task:'底面为 x ≥ 0、y ≥ 0、x + y ≤ 1，顶面为 z = 2 − x − 2y。换一个方向切同一立体，对照两种积分次序。',
  fields:[['t','切片位置',0,1,.01,.36]],modes:[['x','固定 x'],['y','固定 y']],initial:'x',
  examples:[['沿 x 切',[.5],'x'],['沿 y 切',[.5],'y'],['最大截面',[0]],['右端点',[1]]],
  evaluate([t],mode){
    const vert=mode==='x'
    const {section,fixed,vary,...view}=common(t,vert,false)
    const d=num(1-t)
    return {
      ...view,
      reading:'固定 $'+fixed+'='+num(t)+'$，$'+vary+'$ 从零到 $'+d+'$。'+(t===1?'切片宽度降到零。':'金色截面的面积给出这一步的内层积分。'),
      values:[['切片宽度',d],['截面面积',num(section.area),gold],['底面积','1/2',blue],['总体积','1/2',mint]],
      line:vert?r`V=\int_0^1\!\int_0^{1-x}(2-x-2y)\,\mathrm dy\,\mathrm dx\quad=\int_0^1(1-x)\,\mathrm dx=\tfrac12`:
        r`V=\int_0^1\!\int_0^{1-y}(2-x-2y)\,\mathrm dx\,\mathrm dy\quad=\int_0^1\tfrac32(1-y)^2\,\mathrm dy=\tfrac12`,
      why:r`固定 $x=t$，两个端点的高度分别为 $2-t$ 和 $t$，平均高度恒为一。切片宽度为 $1-t$，梯形面积正好是 $1-t$。`+'\n'+
        r`固定 $y=t$，两个高度分别为 $2(1-t)$ 和 $1-t$，平均高度也在变。此时截面面积为 $3(1-t)^2/2$。再沿外层变量从零加到一，所得体积相同。`,
      note:'为同时看清高度与底面，立体图的竖轴按 1/2 缩放。数值按原式计算。'
    }
  }
}
export const density:SpaceModel={
  title:'条件概率和截面积',caption:'在左图换切片，在右图移动红色阈值线',angle:[-64,26],
  task:'三角形 0 < y < x < 1 内，联合密度为 3x，其余为零。固定一个变量，用金色面积占整个截面的比例计算条件概率。',
  fields:[['t','固定变量的取值',0,1,.01,.6],['k','另一个变量的阈值',0,1,.01,.38]],
  modes:[['x','给定 X'],['y','给定 Y']],initial:'x',
  examples:[['均匀切片',[.65,.35],'x'],['斜边切片',[.25,.7],'y'],['事件不可能',[.7,.24],'y'],['包含整片',[.45,.8],'x']],
  evaluate([t,k],mode){
    const vert=mode==='x'
    const {section,fixed,vary,...view}=common(t,vert,true,k)
    const {area,included,conditional}=section
    const end=t===0||t===1
    const left=vert?'Y':'X',right=vert?'X':'Y'
    return {
      ...view,formula:end?r`0<y<x<1\quad f(x,y)=3x`:view.formula,
      reading:end?'当前在三角形边界。请将固定值调到 $(0,1)$ 内。':
        '在 $'+fixed+'='+num(t)+'$ 处，$'+vary+'$ 的范围为 $('+num(section.lo)+','+num(section.hi)+')$。'+(vert?'高度不变，截面是矩形。':'高度随 x 增大，截面是梯形。'),
      values:[['截面面积',num(area),blue],['金色面积',num(included),gold],['条件概率',end||conditional===undefined?'未定义':num(conditional),mint],['总体积','1']],
      line:!end&&conditional!==undefined?'P('+left+r`\le `+num(k)+r`\mid `+right+'='+num(t)+r`)=\frac{`+num(included)+'}{'+num(area)+'}'+(Math.abs(+num(conditional)*area-included)<1e-12?'=':r`\approx`)+num(conditional):
        r`f_X(t)=3t^2\quad f_Y(t)=\tfrac32(1-t^2)\quad (0<t<1)`,
      why:r`三角形上的总体积为 $\int_0^1 3x\cdot x\,\mathrm dx=1$。截面面积是固定变量的边缘密度，可能大于一。在这个截面内，只保留另一个变量不超过阈值 $k$ 的部分，再除以整个截面的面积。`+'\n'+
        (vert?r`固定 $X=t$，条件密度在 $(0,t)$ 上恒为 $1/t$，所以 $0\le k\le t$ 时概率为 $k/t$。当 $k>t$，概率为一。`:
          r`固定 $Y=t$，先判断 $k$ 是否达到 $t$。若 $k\le t$，概率为零。若 $t<k\le1$，则为 $(k^2-t^2)/(1-t^2)$，不能只比较横向长度。`),
      note:end?'图形展示从区域内部趋向边界时的截面极限。边界处不直接用密度比定义条件概率。':'竖轴按 1/3 缩放，显示值按原密度计算。概率只取决于两个面积的比例。'
    }
  }
}
