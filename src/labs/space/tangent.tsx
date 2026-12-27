import {scene,surface,pin,stroke,axis,type Vec} from './scene'
import type {SpaceModel} from './types'
import {arc,format,tex as r} from '../common'
import {blue,gold,mint} from '../Graphs'

const neat=(v:number)=>format(Math.abs(v)<1e-10?0:v,6)
const coeff=(v:number,term:string,lead:boolean)=>{
  const sign=v<0?'-':lead?'':'+'
  return v?sign+(Math.abs(v)===1?'':neat(Math.abs(v)))+term:''
}
const linear=(p:number,q:number,h:number)=>{
  const left=coeff(p,'x',true)+coeff(q,'y',!p)
  return left+(h>0?'-'+neat(h):h<0?(left?'+':'')+neat(-h):left?'':'0')
}
export function tangentData(x:number,y:number,b:number){
  const z=(x*x+b*y*y)/2
  const dx=x,dy=b*y
  return {dx,dy,z,plane:(s:number,t:number)=>z+dx*(s-x)+dy*(t-y)}
}
const f=(x:number,y:number,b:number)=>(x*x+b*y*y)/2
function model(x:number,y:number,b:number,mode:string){
  const s=scene()
  const {z,dx,dy,plane}=tangentData(x,y,b)
  const L=1.38
  surface(s,'jade',(u,v)=>{
    const a=(2*u-1)*L,c=(2*v-1)*L
    return [a,c,f(a,c,b)]
  },{u:64,v:64,uLines:4,vLines:4,alpha:.55})
  axis(s,[-1.52,0,0],[1.72,0,0],'x')
  axis(s,[0,-1.52,0],[0,1.72,0],'y')
  axis(s,[0,0,-.55],[0,0,1.76],'z')
  if(mode==='plane'){
    const h=.76
    surface(s,'sand',(u,v)=>{
      const p=x+(2*u-1)*h,q=y+(2*v-1)*h
      return [p,q,plane(p,q)]
    },{u:8,v:8,uLines:1,vLines:1,glass:true,alpha:.7})
  }
  for(const coord of ['x','y']){
    if(mode!=='plane'&&mode!==coord)continue
    const xx=coord==='x',slope=xx?dx:dy,p=xx?x:y,ink=xx?'sand':'sky'
    const path=(a:number,t:number):Vec=>xx?[a,y,t]:[x,a,t]
    if(mode!=='plane'){
      surface(s,ink,(u,v)=>path(-L+2*L*u,Math.min(-1,z-.12)+v*2.25),{glass:true})
    }
    stroke(s,arc(-L,L,80).map(t=>path(t,xx?f(t,y,b):f(x,t,b))),ink,2.65,{through:true})
    const l=mode==='plane'? .94 : 1.3
    stroke(s,[-l,l].map(t=>path(p+t,z+slope*t)),'ink',2,{dash:true,through:true})
  }
  pin(s,[x,y,z],'rose',undefined,4.8)
  return s
}
function lines(x:number,y:number,b:number){
  const u=(v:number)=>205+v*115,w=(v:number)=>140-v*115
  const rows=arc(-.5,1,15).map(n=>+n.toFixed(1))
  function contour(level:number){
    // Solve 0 ≤ 2·level − b·y² ≤ 1 before tracing, so branches join at x=0.
    if(!b&&(level<0||level>.5))return ''
    const [l,h]=!b?[0,1]:b>0?[(2*level-1)/b,2*level/b]:[2*level/b,(2*level-1)/b]
    if(l>1||h<0)return ''
    const v0=Math.sqrt(Math.max(l,0)),v1=Math.sqrt(Math.min(h,1))
    const line=arc(0,Math.PI,40).map(t=>v0+(v1-v0)*(1-Math.cos(t))*.5)
    let d=''
    for(const i of [-1,1])for(const j of [-1,1]){
      for(const [n,a] of line.entries()){
        const dx=Math.sqrt(Math.max(0,2*level-b*a*a))
        d+=(n?'L':'M')+u(i*dx).toFixed(2)+' '+w(j*a).toFixed(2)
      }
    }
    return d
  }
  return <svg viewBox="0 0 410 280" className="space-chart" role="img" aria-label="拖动观察点查看不同位置的等高线">
    {rows.map(n=><path key={n} d={contour(n)} fill="none" stroke={mint} strokeWidth={1.75} opacity={.73}/>)}
    <rect x={90} y={25} width={230} height={230} stroke="var(--line2)" fill="none"/>
    <path d="M65 140 H345 M205 10 V270" stroke="var(--axis)" strokeWidth="1.4"/>
    <text x={354} y={145} fill="var(--muted)">x</text><text x={177} y={24} fill="var(--muted)">y</text>
    <path d={'M90 '+w(y)+'H320'} stroke={gold} strokeWidth="3"/>
    <path d={'M'+u(x)+' 25V255'} stroke={blue} strokeWidth="3"/>
    <circle r={8} cx={u(x)} cy={w(y)} fill="var(--red)" stroke="var(--plot-bg)" strokeWidth="2"/>
  </svg>
}
export const tangent:SpaceModel={
  title:'偏导数和局部近似',caption:'在等高线图上拖动红点，选择展开位置',angle:[37,26],
  task:'改变 y² 项的系数，看原点怎样从谷底变成鞍点。再移动观察点，对照两个截面上的切线。',
  fields:[['p','观察点的横坐标',-1,1,.05,.5],['q','观察点的纵坐标',-1,1,.05,-.4],['b','曲面的参数',-1,1,.1,-1]],
  modes:[['plane','切平面'],['x','沿 x 切'],['y','沿 y 切']],initial:'plane',
  examples:[['鞍点',[0,0,-1],'plane'],['谷底',[0,0,1],'plane'],['整条谷底',[0,0,0],'plane'],['沿 x 看斜率',[.65,0,-.5],'x'],['沿 y 看斜率',[0,.8,-1],'y']],
  evaluate([x,y,b],mode){
    const {z,dx,dy}=tangentData(x,y,b)
    const atRest=dx===0&&dy===0
    const desc=b===0?'沿着 $x=0$ 的整条直线都有最小值，二阶判别式为零时可以直接看函数。':
      b>0?'两个平方项的系数同号，原点是严格极小点。':'沿横轴升高、沿纵轴降低，原点是鞍点。'
    const condition=mode==='plane'?'金色网格是切平面，两条虚线是坐标方向的切线。':
      mode==='x'?'固定 $y='+neat(y)+'$，金色曲线上虚线的斜率为 $'+neat(dx)+'$。':'固定 $x='+neat(x)+'$，蓝色曲线上虚线的斜率为 $'+neat(dy)+'$。'
    return {
      scene:model(x,y,b,mode),trace:lines(x,y,b),reading:condition+(atRest?'此处两个偏导都为零。':''),
      formula:r`z=\tfrac12(x^2`+coeff(b,'y^2',false)+')',
      drag:(u,v)=>[(410*u-205)/115,(140-280*v)/115],
      line:'z_{'+r`\text{切}}=`+linear(dx,dy,z)+r`\quad f(p,q)=`+neat(z),
      values:[['沿 x 的斜率',neat(dx),gold],['沿 y 的斜率',neat(dy),blue],['二阶判别式',b,mint],['原点',b>0?'极小点':b<0?'鞍点':'非严格极小点']],
      why:r`对 $f(x,y)=(x^2+by^2)/2$，有 $f_x=x$，$f_y=by$。在红点的横纵坐标 $(p,q)$ 处，两条切线的斜率就是 $p$ 和 $bq$。`+'\n'+
        r`$$z_{\text{切}}=f(p,q)+p(x-p)+bq(y-q)$$`+'\n'+
        r`精确高度减去切平面高度为 $[(x-p)^2+b(y-q)^2]/2$。`+desc,
      note:'截面中的虚线表示切线。它在三维图中的视觉斜率会随视角变化，真实斜率由上面的偏导数给出。'
    }
  }
}
