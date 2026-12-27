import {scene,surface,stroke,pin,axis,type Vec} from './scene'
import {arc,PI,format,tex as r} from '../common'
import {mint,gold} from '../Graphs'
import type {SpaceModel} from './types'

const span=1.5
const fixed=(n:number)=>+n.toFixed(9)
export function classify(c:number,h:number){
  const square=fixed(c+h*h)
  const kind=c>0?'单叶双曲面':c<0?'双叶双曲面':'圆锥面'
  const locus=square>0?'圆':square<0?'空集':'单点'
  const radius=square<0?undefined:Math.sqrt(square)
  const end=c<0?Math.sqrt(-c):0
  return {square,kind,locus,radius,end}
}
type Interval=[number,number]
function intervals(c:number):Interval[]{
  const g=classify(c,0).end
  return c>0?[[-span,span]]:[[-span,-g],[g,span]]
}
function profile(c:number,h:number){
  const X=(x:number)=>250+71*x,Y=(z:number)=>130-z*70
  function branch(a:number,b:number,i:number){
    const points=arc(0,PI,100).map(t=>a+(b-a)*(1-Math.cos(t))/2)
    return points.map((v,k)=>(k?'L':'M')+X(i*Math.sqrt(Math.max(0,v*v+c)))+' '+Y(v)).join('')
  }
  const {radius}=classify(c,h)
  return <svg viewBox="0 0 500 260" role="img" aria-label="过轴纵截面和当前截痕位置" className="space-chart">
    <path d="M55 130H456M250 5V255" stroke="var(--axis)" strokeWidth={1.5}/>
    <text x={466} y={134} fill="var(--muted)">x</text>
    <text x={267} y={18} fill="var(--muted)">z</text>
    {intervals(c).map(([a,b])=><path key={a} d={branch(a,b,-1)+branch(a,b,1)} fill="none" stroke={mint} strokeWidth={3}/>)}
    <path d={'M65 '+Y(h)+'H435'} fill="none" stroke={gold} strokeWidth={2} strokeDasharray="8 6"/>
    {radius!==undefined&&<>
      <path d={'M'+X(-radius)+' '+Y(h)+'H'+X(radius)} stroke={gold} strokeWidth={4}/>
      {[-1,1].map(i=><circle key={i} cx={X(i*radius)} cy={Y(h)} r="6.5" fill={gold} stroke="var(--plot-bg)" strokeWidth="2"/>)}
    </>}
    <text x={40} y={Y(h)+6} fill={gold}>h</text>
  </svg>
}
function figure(c:number,h:number,cut:boolean){
  const s=scene(),{radius}=classify(c,h)
  const at=(z:number,theta:number):Vec=>{
    const r=Math.sqrt(Math.max(z*z+c,0))
    return [r*Math.cos(theta),r*Math.sin(theta),z]
  }
  const filled=(a:number,b:number)=>{
    if(b<=a)return
    const n=4*Math.max(3,Math.round((b-a)*5))
    surface(s,'jade',(u,v)=>at(a+(b-a)*(1-Math.cos(u*PI))/2,v*2*PI),{u:n,v:84,uLines:4,vLines:7,alpha:.54})
  }
  for(const [a,b] of intervals(c)){
    filled(a,cut?Math.min(b,h):b)
    if(cut&&h<b){
      const start=Math.max(a,h)
      for(const angle of arc(0,2*PI,12).slice(0,12)){
        stroke(s,arc(0,PI,30).map(t=>at(start+(b-start)*(1-Math.cos(t))/2,angle)),'jade',1,{alpha:.52,dash:true})
      }
      stroke(s,arc(0,2*PI,84).map(t=>at(b,t)),'jade',1.5,{alpha:.58})
    }
  }
  const edge=1.9
  surface(s,'sand',(u,v)=>[edge*(u*2-1),edge*(v*2-1),h],{glass:true,u:8,v:8,uLines:2,vLines:2,alpha:.49})
  if(radius!==undefined&&radius>0){
    stroke(s,arc(0,2*PI,128).map(t=>at(h,t)),'sand',2.7,{through:true})
    stroke(s,[[0,0,h],at(h,0)],'ink',1.8,{through:true})
  }
  if(radius!==undefined)pin(s,[0,0,h],'rose',undefined,4)
  axis(s,[0,0,-1.86],[0,0,2.04],'z')
  s.extent=[[0,0,2.06],[0,0,-1.98]]
  for(const z of [-span,span])for(const x of [-edge,edge])for(const y of [-edge,edge])s.extent.push([x,y,z])
  return s
}
export const quadric:SpaceModel={
  title:'水平截痕与曲面类型',caption:'上下拖动截面，观察交点如何并合或分离',angle:[26,21],
  task:'每个高度的横截痕由 x² + y² = h² + c 决定。让 c 穿过零，寻找交圆缩成一点或完全消失的高度。',
  fields:[['h','截面高度',-1.5,1.5,.05,.35],['c','方程右端',-1,1,.05,.5]],
  modes:[['cut','移去上方'],['all','全部曲面']],initial:'cut',
  examples:[['单叶腰部',[0,.5]],['圆锥顶点',[0,0]],['双叶空隙',[0,-.25]],['恰好相切',[.5,-.25]],['观察上叶',[1.1,-.5]]],
  evaluate([h,c],mode){
    const {square,radius,kind,locus}=classify(c,h)
    const desc=square<0?'平方和不可能为负，当前截面与曲面没有交点。':
      square===0?'两个平方都只能为零，交点是 $(0,0,'+h+')$。':'交圆的圆心为 $(0,0,'+h+')$。金色轮廓表示圆周，半径由平方根给出。'
    return {
      formula:'x^2+y^2-z^2='+c+r`\quad z=`+h,
      scene:figure(c,h,mode==='cut'),trace:profile(c,h),drag:(_,v)=>[(130-v*260)/70,c],
      reading:desc,line:'x^2+y^2=('+h+')^2'+(c>=0?'+':'')+c+'='+square,
      values:[['曲面类型',kind,mint],['截痕',locus,gold],['平方和',square],['半径',radius===undefined?'不存在':format(radius,6)]],
      why:c>0?r`每个实数高度都给出正的半径。在 $h=0$ 处半径最小，为 $\sqrt c$，因而整个面在中间连成一片。`:
        c<0?r`只有 $\lvert h\rvert\ge\sqrt{-c}$ 的高度才有截痕，等号处为单点。中间没有任何点，所以曲面分成上下两叶。`:
        r`此时半径为 $\lvert h\rvert$，与到原点的竖直距离成正比。上下两部分在原点相接，构成双圆锥。`,
      note:'图中只绘出高度在 −1.5 到 1.5 之间的部分。金色方片表示用于切割曲面的水平平面。'
    }
  }
}
