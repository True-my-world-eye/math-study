import {PI,tex as r,arc,format} from '../common'
import {mint,gold,blue} from '../Graphs'
import {Rat} from '../matrix'
import {scene,stroke,surface,pin,type Vec} from './scene'
import type {SpaceModel} from './types'

const N=60
const exact=(a:number,b=N)=>new Rat(BigInt(a),BigInt(b))
const txt=(v:number)=>exact(v).text()
export function washerAt(x:number,a:number){
  const outer=Math.max(a,x-a),hole=Math.max(0,a-x)
  return {outer,hole,factor:(outer-hole)*(outer+hole)}
}
export function volumeByParts(a:number){
  const u=Math.min(2*a,1)
  return [2*a**3/3,a*a*(u-a),a<.5?((1-a)**3-a**3)/3:0]
}
function sectionDrawing(x:number,a:number){
  const {outer,hole}=washerAt(x,a)
  const right=455,mid=98,xx=48+218*x,yy=(t:number)=>174-148*t
  const scale=74/Math.max(a,1-a)
  const circle='M'+(right-outer*scale)+' '+mid+'a'+outer*scale+' '+outer*scale+' 0 1 0 '+2*outer*scale+' 0a'+outer*scale+' '+outer*scale+' 0 1 0 '+(-2*outer*scale)+' 0'
  const letter=(x:number,y:number,t:string,c='var(--muted)')=><text x={x} y={y} fill={c} textAnchor="middle">{t}</text>
  return <svg viewBox="0 0 580 210" role="img" aria-label="横向移动切片，纵向移动转轴。右边是对应的旋转截面。" className="space-chart washer-chart">
    <path d="M48 174 266 26 V174Z" fill={mint} fillOpacity=".13" stroke={mint} strokeWidth="1.8"/>
    <path d="M48 12V174H288" fill="none" stroke="var(--axis)" strokeWidth="1.45"/>
    {letter(31,24,'y')}{letter(289,193,'x')}{letter(33,193,'0')}{letter(266,193,'1')}{letter(211,41,'y = x',mint)}
    <path d={'M34 '+yy(a)+'H292'} stroke={blue} strokeWidth="2" strokeDasharray="6 5"/>
    {letter(308,yy(a)+5,'a',blue)}
    <path d={'M'+xx+' '+yy(x)+'V174'} stroke={gold} strokeWidth="5" fill="none" strokeLinecap="round"/>
    <circle r="5" cx={xx} cy={yy(x)} fill={gold} stroke="var(--plot-bg)" strokeWidth={1.4}/>
    <path d="M344 24V184" stroke="var(--line2)" strokeWidth={1.4}/>
    {outer>0&&<path d={circle} stroke={gold} strokeWidth={2} fill={gold} fillOpacity=".25"/>}
    {hole>0&&<circle r={hole*scale} cx={right} cy={mid} fill="var(--plot-bg)" stroke={gold} strokeWidth={2}/>}
    <path d={'M455 98h'+outer*scale} stroke={gold} strokeWidth="2.5" strokeLinecap="round"/>
    {hole>0&&<path d={'M455 98v-'+hole*scale} stroke={blue} strokeWidth={2.5} strokeLinecap="round"/>}
    <circle cx={455} cy={98} r="3.5" fill={blue}/>
    {letter(right,195,x===0?'截面面积为零':hole>0?'圆环截面':'圆盘截面',gold)}
    {outer*scale>25&&letter(right+outer*scale*.65,mid-7,'R',gold)}
    {hole*scale>26&&letter(right-12,mid-hole*scale*.42,'r',blue)}
  </svg>
}
function body(x:number,a:number,mode:string){
  const s=scene()
  // x is axial. Local z is measured from y = a, the other radial coordinate points into the page.
  const at=(v:number,radius:number,t:number):Vec=>[v,radius*Math.sin(t),radius*Math.cos(t)]
  const ring=(v:number,d:number)=>arc(0,2*PI,96).map(t=>at(v,d,t))
  const cut=mode==='cut'?x:1,cap=washerAt(cut,a),section=washerAt(x,a)
  const surfacePart=(l:number,h:number,inside=false)=>{
    if(h<=l)return
    const radius=(v:number)=>inside?washerAt(v,a).hole:washerAt(v,a).outer
    surface(s,inside?'sky':'jade',(u,v)=>{
      const t=l+u*(h-l)
      return at(t,radius(t),2*PI*v)
    },{u:Math.ceil(10*(h-l)),v:96,uLines:1,vLines:8,alpha:.49,rim:false})
    stroke(s,ring(l,radius(l)),inside?'sky':'jade',1.5)
    stroke(s,ring(h,radius(h)),inside?'sky':'jade',1.5)
  }
  surfacePart(0,Math.min(cut,2*a))
  surfacePart(2*a,cut)
  if(a>0)surfacePart(0,Math.min(a,cut),true)
  const exposed=mode==='cut'||x===1
  if(cap.outer>cap.hole)surface(s,exposed?'sand':'jade',(u,v)=>
    at(cut,cap.hole+(cap.outer-cap.hole)*u,2*PI*v),{u:1,v:96,vLines:12,alpha:.3})
  if(exposed&&cut<1){
    const dx=[cut,...(2*a>cut&&2*a<1?[2*a]:[]),1]
    for(const v of dx.slice(1))stroke(s,ring(v,washerAt(v,a).outer),'jade',1.25,{alpha:.62,dash:v!==1})
    for(const t of arc(0,2*PI,12).slice(0,-1)){
      stroke(s,dx.map(u=>at(u,washerAt(u,a).outer,t)),'jade',1,{alpha:.53,dash:true})
      if(a>x)stroke(s,[at(x,a-x,t),[a,0,0]],'sky',.9,{alpha:.55,dash:true})
    }
  }
  stroke(s,[[-.2,0,0],[1.21,0,0]],'sky',1.6,{dash:true,through:true,alpha:.85})
  stroke(s,ring(x,section.outer),'sand',2.65,{through:true})
  if(section.hole>0)stroke(s,ring(x,section.hole),'sky',1.8,{through:true})
  stroke(s,[[x,0,-a],[x,0,x-a]],'ink',2.75,{through:true})
  pin(s,[1.21,0,0],'sky','y = a')
  pin(s,[x,0,0],'sky')
  s.extent=[...ring(0,a),...ring(1,Math.max(1-a,a)),[-.23,0,0],[1.29,0,0]]
  return s
}
export const rotation:SpaceModel={
  title:'绕水平轴旋转',caption:'左图拖动切片和转轴，右图查看截面',angle:[36,17],
  task:'固定横坐标 x，把从 0 到 x 的竖线段绕 y = a 旋转。先找离轴最近的点，再比较两个端点谁更远。',
  fields:[['x','切片位置',0,N,1,32,txt],['a','转轴高度',0,N,1,20,txt]],
  modes:[['cut','沿截面切开'],['all','完整外形']],initial:'cut',
  examples:[['圆环',[10,20]],['圆盘',[30,20]],['上端更远',[51,20]],['转轴在底边',[40,0]],['转轴在顶点',[35,60]]],
  evaluate([k,m],mode){
    const x=k/N,a=m/N,u=Math.min(2*m,N)
    const {outer,hole,factor}=washerAt(x,a)
    const steps:{title:string,math:string,active:boolean,go:number[]}[]=[]
    const info=k<m?'整段在转轴下方，最近点是上端。':k===m?'上端刚到转轴，内半径降为零。':
      k<2*m?'线段跨过转轴，下端更远。':k===2*m?'端点等距，从这里起外半径换边。':m>0?'上端比下端离轴更远。':'转轴在底边，外半径等于 x。'
    const parts=[2*m**3,3*m*m*(u-m),m*2<N?(N-m)**3-m**3:0]
    const active=k<m?0:k<=2*m?1:2
    const integral=(l:number,h:number,f:string,i:number,title:string)=>{
      if(h<=l)return
      const value=exact(parts[i],3*N**3).tex()
      const math=r`\int_{`+exact(l).tex()+'}^{'+exact(h).tex()+'}'+f+r`\,\mathrm dx=`+value
      steps.push({title,math,active:i===active||(k===m&&m===N&&i===0)||(!m&&i===2),go:[Math.round((l+h)/2),m]})
    }
    const axis=exact(m).tex()
    integral(0,m,'('+exact(2*m).tex()+'x-x^2)',0,'圆环，内半径逐渐缩小')
    integral(m,u,exact(m*m,N*N).tex(),1,'圆盘，下端决定外半径')
    integral(u,N,m?'(x-'+axis+')^2':'x^2',2,'圆盘，上端决定外半径')
    const exactVolume=exact(parts.reduce((sum,v)=>sum+v,0),3*N**3)
    const total=PI*volumeByParts(a).reduce((s,v)=>s+v,0)
    return {
      scene:body(x,a,mode),reading:(k===0?'线段退化成点，截面积为零。':info)+' '+(mode==='cut'?'虚线勾出切掉的部分。':'金色轮廓标出所选截面。'),
      formula:r`0\le y\le x\le 1\quad y=a=`+axis,
      trace:sectionDrawing(x,a),
      drag:(u,v)=>u*580>344?[]:[Math.round((u*580-48)/218*N),Math.round((174-v*210)/148*N)],
      values:[['外半径 R',txt(Math.round(outer*N)),gold],['内半径 r',txt(Math.round(hole*N)),blue],
        ['截面积 A(x)',format(PI*factor,6),gold],['总体积 V',format(total,6),mint]],
      steps,line:r`V=\pi\int_0^1(R^2-r^2)\,\mathrm dx=`+exactVolume.tex()+r`\pi`,
      why:r`每一片的外半径为 $R=\max(a,x-a)$，内半径为 $r=\max(0,a-x)$。把两端到轴的距离都写下来，穿过转轴时，离轴最近的点就在轴上。`+'\n'+
        (m===0?'此时转轴正好是底边。每个截面都是半径为 $x$ 的圆盘，整个立体是圆锥。':m===N?'除右端点外，其余非退化截面都是圆环。末端的内半径刚好降到零。':
        u===N?'在 $x=a$ 处，内半径变为零。$2a$ 已经达到或越过右边界，外半径在本题范围内始终为 $a$。':
        '先在 $x=a$ 处从圆环换成圆盘。再解 $x-a=a$ 得到第二个分点 $x=2a$，之后最远端从下端换成上端。'),
      note:'分段式分别计算各段体积除以 π 的值。两部分旋转出的同心圆盘若有重合，只算一次。'
    }
  }
}
