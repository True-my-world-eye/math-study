import {arc,PI} from '../../labs/common'
import {axis,pin,scene,stroke,surface,type Camera,type Hue,type Scene,type Vec} from '../../labs/space/scene'
import {planeIntersections} from './compareValues'
import {capAt} from './quantities'

export type Model={
  title:string
  angle:Camera
  initial:[number,number]
  action:string
  labels?:string[]
  build:(k:number,m:number)=>{s:Scene,math:string,text:string,display:string,label:string,min?:number,max:number,step?:number,profile?:number[],presets?:[number,string][]}
}
const fixed=(x:number,n=3)=>String(+x.toFixed(n))
const polar=(r:number,t:number,z:number):Vec=>[r*Math.cos(t),r*Math.sin(t),z]
const rim=(s:Scene,r:number,z:number,hue:Hue='jade',dash=false)=>{
  if(r>0)stroke(s,arc(0,2*PI,100).map(t=>polar(r,t,z)),hue,1.9,{dash})
}
function patch(s:Scene,z:number,r:number,hue:Hue='sand',hole=0,glass=false){
  if(r<=0)return
  if(r>hole)surface(s,hue,(u,v)=>polar(hole+(r-hole)*u,2*PI*v,z),{v:64,u:2,rim:false,glass})
  rim(s,r,z,hue)
  if(hole>0)rim(s,hole,z,hue)
}
const unitAngles=(v:number)=>[Math.cos(2*PI*v),Math.sin(2*PI*v)] as const
const markAxis=(s:Scene,z0:number,z1:number,name:string)=>axis(s,[0,0,z0],[0,0,z1],name)
const wet={u:18,v:64,glass:true,uLines:6,vLines:8,rim:false,alpha:.36} as const
const solid={u:36,v:36,uLines:4,vLines:4,alpha:.44} as const

export function stationaryValue(single:boolean,x:number,y:number){
  return single?(y+2-x*x)*Math.exp(-y):(2*x*x-y*y)*Math.exp(x)
}

function station(single:boolean):Model{
  return {
    title:single?'沿着截线找曲面的最高点':'一个鞍点，一个局部峰顶',angle:[-39,27],
    initial:[0,0],action:'选择驻点',labels:single?undefined:['原点','(−2, 0)'],
    build(deg,m){
      const s=scene(),a=single?0:m?-2:0,b=single?-1:0
      const delta=single?.55:m?1:.57
      const f=(x:number,y:number)=>stationaryValue(single,x,y)
      const at=(x:number,y:number):Vec=>[x,y,f(x,y)]
      const ang=deg*PI/180
      const step=(t:number)=>at(a+t*delta*Math.cos(ang),b+t*delta*Math.sin(ang))
      surface(s,'jade',(u,v)=>at(a+delta*(2*u-1),b+delta*(2*v-1)),solid)
      stroke(s,arc(-1,1,80).map(step),'sand',3,{through:true})
      const center=at(a,b),end=step(1)
      const [,,z0]=center,[,,z1]=end
      stroke(s,[[a-delta,b,z0],[a+delta,b,z0]],'slate',1,{dash:true,through:true})
      stroke(s,[[a,b-delta,z0],[a,b+delta,z0]],'slate',1,{dash:true,through:true})
      pin(s,center,'ink',undefined,4)
      pin(s,end,'sand',undefined,4)
      const message=single?'选定驻点 $(0,-1)$，固定纵坐标时横向截线在中点最高。全局结论还要用解析中的上界。':m?'在 $(-2,0)$ 附近，截线从中点向两侧降低。负定的二阶型保证局部极大。':'在原点附近，沿横轴向上，沿纵轴向下。只需两个方向就能排除极值。'
      return {s,profile:arc(-1,1,96).map(t=>step(t)[2]-z0),math:'$\\Delta f'+(Math.abs(z1-z0)<1e-10?'=0':'\\approx '+fixed(z1-z0,5))+'$',
        text:message+' 橙色端点到中心的水平距离为 '+delta+'，读数为端点函数值减去中心函数值。',
        label:'截线方向',max:180,display:deg+'°',presets:[[0,'沿 x'],[45,'45°'],[90,'沿 y']]}
    }
  }
}

export function ellipsePoint(angle:number,k=1):Vec{
  return [.6+.4*k*Math.cos(angle),2/Math.sqrt(5)*k*Math.sin(angle),.2+.8*k*Math.cos(angle)]
}
const stokes:Model={
  title:'同一条边界，比较圆盘和它的投影',angle:[-36,22],
  initial:[50,0],action:'比较面积',labels:['球面截圆','向下投影','只看投影'],
  build(deg,mode){
    const s=scene(),t=deg*PI/180,p=ellipsePoint(t)
    const at=(u:number,v:number)=>ellipsePoint(2*PI*v,u)
    const flat=([x,y]:Vec):Vec=>[x,y,0]
    if(mode===0){
      // Three great circles of the source sphere make the slice legible at any angle.
      for(let i=0;i<3;i++)stroke(s,arc(0,2*PI,96).map(t=>[1+(i===0?0:Math.cos(t)),i===1?0:i===0?Math.cos(t):Math.sin(t),i===2?0:Math.sin(t)] as Vec),'slate',.95,{dash:true,alpha:.85})
      pin(s,[1,0,0],'ink','球心')
      stroke(s,[[1,0,0],at(0,0)],'ink',1.3,{through:true,dash:true})
    }
    if(mode!==2){
      surface(s,'jade',at,{u:6,v:64,rim:false,vLines:16,glass:true})
      stroke(s,arc(0,2*PI,100).map(t=>ellipsePoint(t)),'jade',2.4)
      stroke(s,[at(0,0),p],'sand',2.4)
      const normal:Vec=[.6-2/Math.sqrt(5),0,.2+1/Math.sqrt(5)]
      axis(s,at(0,0),normal,'n','ink')
      pin(s,p,'sand')
    }
    if(mode!==0){
      surface(s,'sky',(u,v)=>flat(at(u,v)),{u:3,v:64,glass:true,rim:false})
      stroke(s,arc(0,2*PI,100).map(t=>flat(ellipsePoint(t))),'sky',2)
      if(mode===1){
        for(const t of arc(0,1,12))stroke(s,[at(1,t),flat(at(1,t))],'slate',.94,{dash:true})
        stroke(s,[p,flat(p)],'sand',2)
      }
      stroke(s,[flat(at(0,0)),flat(p)],'sand',2)
      pin(s,flat(p),'sand')
    }
    return {s,label:'绕圆心转过的角度',max:360,display:deg+'°',step:2,
      math:['$S=4\\pi/5$','$S_{xy}=S/\\sqrt5$','$S_{xy}=4\\pi/(5\\sqrt5)$'][mode],
      text:['绿色圆盘的圆心为 $(3/5,0,1/5)$。转动半径，圆周上的点同时在球和平面上。','绿色圆盘投到水平面变成蓝色椭圆。面积恰好乘了单位法向量的竖直分量。','蓝色椭圆的两个半轴分别为 $2/5$ 和 $2/\\sqrt5$。在投影面上积分时，方向因子已经包含在面积里。'][mode]}
  }
}

const cap:Model={
  title:'活动球面上有多大一块留在定球里',angle:[-30,12],
  initial:[24,0],action:'观察方式',labels:['两只球','只看球冠'],
  build(n,mode){
    const r=n/30,{depth,edge,area}=capAt(r),s=scene()
    const z=1-r*r/2
    const at=(a:number,t:number,h:number,k:number)=>polar(k*Math.sin(a),t,h-k*Math.cos(a))
    if(mode===0){
      for(const [k,h,hue] of [[1,0,'sky'],[r,1,'slate']] as const){
        for(let i=0;i<5;i++)stroke(s,arc(0,2*PI,96).map(a=>at(a,i*PI/5,h,k)),hue,.85,{alpha:.73})
        rim(s,k,h,hue,true)
      }
      pin(s,[0,0,0],'sky')
    }
    if(n>0&&n<60){
      const theta=Math.acos(r/2)
      surface(s,'jade',(u,v)=>at(theta*u,2*PI*v,1,r),{...wet,glass:false})
      rim(s,edge,z,'sand')
      stroke(s,[[0,0,z],[edge,0,z]],'sand',1.8,{through:true})
    }
    stroke(s,[[0,0,1-r],[0,0,z]],'sand',2.8,{through:true})
    pin(s,[0,0,1],'ink','活动球心',3)
    stroke(s,[[0,0,1],[0,0,z]],'slate',1.5,{dash:true})
    s.extent=[[-2,-2,-1],[2,2,3],[-2,2,-1],[2,-2,3],[2,-2,-1],[-2,2,3]]
    return {s,label:'半径比 R / a',max:60,display:n===40?'4/3':fixed(r),presets:[[15,'1/2'],[30,'1'],[40,'4/3'],[60,'2']],
      math:'$S/a^2\\approx '+fixed(area,4)+'$',text:(n===60?'活动球恰好包含定球，相交处仅剩一点。':n===0?'半径为零是退化边界。':'绿色部分是活动球面在定球内部的球冠，橙色圆圈是两球交线。')+' 当前球冠高约为 $'+fixed(depth,4)+'a$。'}
  }
}

function snowModel(hemi:boolean):Model{
  return {title:hemi?'融去一半半径还剩多少体积':'融化的雪堆为什么匀速变矮',angle:[-25,18],initial:[50,0],
    action:'选择显示',labels:['与初始轮廓对照','只看剩余'],
    build(n,mode){
      const s=scene(),h=1-n/100
      const r=hemi?h:h/Math.SQRT2
      const outline=(u:number,v:number,k:number)=>{
        const t=2*PI*v
        return hemi?polar(k*Math.sin(u*PI/2),t,k*Math.cos(u*PI/2)):polar(k*u/Math.SQRT2,t,k*(1-u*u))
      }
      if(!mode){
        for(let i=0;i<8;i++)stroke(s,arc(0,1,40).map(u=>outline(u,i/8,1)),'slate',1.1,{alpha:.68,dash:true})
        rim(s,hemi?1:Math.SQRT1_2,0,'slate',true)
      }
      if(h>0){
        surface(s,'jade',(u,v)=>outline(u,v,h),{...wet,glass:false})
        rim(s,r,0,'sky')
        stroke(s,[[r,0,0],[0,0,0],[0,0,h]],'sand',2,{through:true})
        pin(s,[0,0,h],'sand')
      }
      const q=hemi?1:Math.SQRT1_2
      s.extent=[[-q,-q,0],[q,q,0],[-q,q,0],[q,-q,0],[0,0,1]]
      return {s,label:'已经过的时间',max:100,display:fixed(n*(hemi?.06:1),2)+' 小时',
        math:'$V/V_0='+fixed(h**3,6)+'$',text:(hemi?'半径余下初值的 '+fixed(h*100,1)+'%。':'剩余高度为 '+fixed(h*130,1)+' 厘米。')+' 露出的面积是初值的 '+fixed(h*h*100,2)+'%。底部贴地，不计入融化表面。',
        presets:[[0,'起点'],[50,hemi?'3 小时':'50 小时'],[100,'融完']]}
    }}
}
export const firstSolids:Record<string,Model>={
  'p1-2026-17':station(false),'p2-2026-19':station(false),'p3-2026-19':station(false),
  'p2-2025-19':station(true),'p1-2024-20':stokes,
  'p1-1989-19':cap,'p1-1989-44':cap,'p1-2001-16':snowModel(false),'p2-2001-17':snowModel(true)
}

type Revolve={
  title:string
  axis:string
  edges:[number,number]
  start?:number
  outer:(x:number)=>number
  inner?:(x:number)=>number
  explain:string
  center?:number
  presets?:[number,string][]
}
const zero=()=>0
export function washerArea(def:Revolve,t:number){
  const [a,b]=def.edges
  const z=a+t*(b-a)
  const r=def.outer(z),h=(def.inner||zero)(z)
  return {z,r,h,area:PI*(r*r-h*h)}
}
export const revolving:Record<string,Revolve>={
  'p2-1993-17':{
    title:'绕右侧直线旋转，左端描出外圆',axis:'x = 2',edges:[0,1],outer:y=>1+Math.sqrt(1-y*y),inner:y=>2-y,
    explain:'沿竖直方向移动圆环。转轴在右侧，圆弧上的点距离轴更远，直线上的点更近。'
  },
  'p2-1994-20':{
    title:'转轴位于上方，内半径何时归零',axis:'y = 3',edges:[-2,2],outer:()=>3,inner:x=>Math.abs(x*x-1),
    explain:'沿横坐标看截面，转轴到横轴的距离固定为三。在正负一处，内半径都为零。',
    presets:[[25,'x = −1'],[50,'x = 0'],[75,'x = 1']]
  },
  'p2-2016-20':{
    title:'体积要相减，两层表面却要相加',axis:'x',edges:[0,1],
    outer:x=>Math.sqrt(1-x*x),inner:x=>Math.max(0,1-x**(2/3))**1.5,
    explain:'蓝色是内表面，绿色是外表面。两端的半径各自相等，不用补平面端盖。'
  },
  'p3-1988-17':{
    title:'直线转出内锥，抛物线转出外层',axis:'x',edges:[0,1],outer:x=>x*x,inner:x=>Math.max(2*x-1,0),start:65,
    explain:'切点横坐标为一。沿横轴走到一半后，切线才升到横轴上方，截面由圆盘变为圆环。',
    presets:[[25,'圆盘'],[50,'锥尖'],[75,'圆环']]
  },
  'p1-2013-19':{
    title:'旋转直线的腰部与形心高度',axis:'z',edges:[0,2],outer:z=>Math.hypot(1-z,z),center:1.4,
    explain:'截面在高度二处分量更重，把形心推到中点上方。标出的白点为形心。',
    presets:[[25,'最细处'],[50,'中间'],[70,'形心']]
  },
  'p1-2027-19':{
    title:'沿纵轴移动一块水平圆盘',axis:'y',edges:[0,Math.E-1],outer:y=>Math.sqrt(Math.log1p(y)),center:(Math.E**2-3)/4,
    explain:'白点为形心。上方截面积大，形心高度约为 1.097，高于中点。积分微元要乘以圆盘面积。'
  },
  'p1-1987-15':{
    title:'圆盘封住抛物面，补面的法向沿纵轴正方向',axis:'y',edges:[1,3],outer:y=>Math.sqrt(y-1),start:100,
    explain:'顶盖面积为 $2\\pi$，外向通量为负。移动圆盘可以看见横截面积与高度呈线性关系。',
    presets:[[0,'顶点'],[50,'中部'],[100,'盖面']]
  },
  'p1-2018-17':{
    title:'沿横轴切开半个椭球',axis:'x',edges:[0,1],outer:x=>Math.sqrt((1-x*x)/3),start:0,
    explain:'补在零处的圆盘取横轴负方向。在盖面上第一分量为零，这里才可以直接用闭合面的积分。',
    presets:[[0,'补面'],[50,'中段'],[100,'顶点']]
  },
  'p2-1987-09':{
    title:'平移正弦曲线后截面半径也增加',axis:'x',edges:[0,PI],outer:x=>1+Math.sin(x),start:30,
    explain:'半径在一和二之间。与半径成正比的是圆周长，截面积要乘半径的平方。',
    presets:[[0,'左端'],[50,'中点'],[100,'右端']]
  }
}
revolving['p3-1988-39']=revolving['p3-1988-17']
revolving['p1-1987-36']=revolving['p1-1987-15']

function revolve(def:Revolve):Model{
  const {title,axis:axisName,edges:[a,b],outer,inner,explain,center}=def
  return {
    title,angle:[-28,23],initial:[def.start??50,0],action:'切开外层观察',
    labels:['全貌','剖开','只看截面'],
    build(n,mode){
      const s=scene(),{r,h,z,area}=washerArea(def,n/100)
      const theta=(v:number)=>mode===1?PI*v:2*PI*v
      const skin=(radius:(z:number)=>number,hue:Hue)=>{
        surface(s,hue,(u,v)=>{
          const t=a+(b-a)*u
          return polar(radius(t),theta(v),t)
        },{...wet,u:48,uLines:8,alpha:.4})
        for(const t of [a,b])stroke(s,arc(0,1,64).map(v=>polar(radius(t),theta(v),t)),hue,1.7)
      }
      if(mode!==2){
        skin(outer,'jade')
        if(inner)skin(inner,'sky')
      }
      if(mode===1)for(const dir of [-1,1]){
        surface(s,'jade',(u,v)=>{
          const z=a+(b-a)*u,d=(inner||zero)(z)
          return [dir*(d+(outer(z)-d)*v),0,z]
        },{u:48,v:1,glass:true})
      }
      const m=Math.max(...arc(a,b,100).map(outer))
      const lift=Math.max(m,b-a)*.14
      markAxis(s,a-lift,b+lift,axisName)
      patch(s,z,r,'sand',h)
      stroke(s,[[h,0,z],[r,0,z]],'ink',2,{through:true})
      pin(s,[r,0,z],'sand')
      if(h>0)pin(s,[h,0,z],'sky')
      if(center!==undefined)pin(s,[0,0,center],'ink',undefined,4)
      s.extent=arc(0,2*PI,24).flatMap(t=>[polar(m,t,a-lift),polar(m,t,b+lift)])
      return {s,label:'截面位置',display:fixed(z),max:100,presets:def.presets,
        math:'$S\\approx '+fixed(area,4)+'$',
        text:'将旋转轴竖直放置。'+(inner?'外半径 '+fixed(r)+'，内半径 '+fixed(h)+'。':'半径 '+fixed(r)+'。')+explain}
    }
  }
}

export function obliqueCone(u:number,t:number,r=1):Vec{
  // e1 = (-1,-1,2)/√6 and e2 = (1,-1,0)/√2 span the section.
  const d=u/3,c=d*r*Math.cos(t),b=u*r*Math.sin(t)/Math.sqrt(3)
  return [d-c+b,d-c-b,d+2*c]
}
const cone:Model={
  title:'母线绕空间对角线扫出圆锥',angle:[13,10],initial:[360,1],action:'闭合曲面',labels:['只看侧面','加上圆盘'],
  build(n,mode){
    const s=scene(),t=n*PI/180
    const o:Vec=[0,0,0]
    if(n>0){
      surface(s,'jade',(u,v)=>obliqueCone(u,t*v),wet)
      stroke(s,arc(0,t,80).map(v=>obliqueCone(1,v)),'jade',2.3)
      if(mode)surface(s,'sky',(u,v)=>obliqueCone(1,t*v,u),{...wet,u:2,uLines:0})
    }
    stroke(s,[o,[0,0,1]],'slate',1.5,{dash:true})
    stroke(s,[o,obliqueCone(1,t),[1/3,1/3,1/3]],'sand',2.25)
    axis(s,o,[.6,.6,.6],'n','ink')
    pin(s,[0,0,1],'ink','z')
    s.extent=arc(0,2*PI,64).map(t=>obliqueCone(1,t)).concat([o,[.6,.6,.6]])
    return {s,label:'母线转角',display:n+'°',min:0,max:360,step:5,presets:[[0,'起点'],[180,'半圈'],[360,'封口位置']],
      math:'$h=1/\\sqrt3,\\ r=\\sqrt{2/3}$',text:(n===360?'上端为完整的圆，下端退化为原点。':'拖动母线到一整圈，观察它与轴的夹角保持不变。')+
        (mode?' 蓝色补面取沿轴向上的法向，求侧面时要扣除这一面的通量。':' 被扫过的部分为侧面。橙色母线长一，在轴上的投影正是锥高。')}
  }
}

const octant:Model={
  title:'逐面合上第一卦限内的椭球',angle:[-38,24],initial:[3,0],action:'显示方式',labels:['看整体','只看补面'],
  build(n,mode){
    const s=scene()
    const at=(t:number,p:number):Vec=>[.5*Math.cos(t)*Math.sin(p),Math.sin(t)*Math.sin(p),Math.cos(p)]
    const r=(v:number)=>v*PI/2
    const cap=(idx:number,u:number,v:number):Vec=>{
      const a=idx===0?at(PI/2,r(v)):idx===1?at(0,r(v)):at(r(v),PI/2)
      return [u*a[0],u*a[1],u*a[2]]
    }
    if(!mode)surface(s,'jade',(u,v)=>at(r(u),r(v)),{...wet,u:20,v:20,rim:true,uLines:4,vLines:4})
    for(let i=0;i<n;i++)surface(s,i===n-1?'sand':'sky',(u,v)=>cap(i,u,v),{u:1,v:32,glass:true})
    axis(s,[0,0,0],[.66,0,0],'x')
    axis(s,[0,0,0],[0,1.14,0],'y')
    markAxis(s,0,1.18,'z')
    return {s,label:'补面数',display:n+' / 3',max:3,presets:[[0,'原曲面'],[1,'加 x = 0'],[2,'再加 y = 0'],[3,'封闭']],
      math:['$4x^2+y^2+z^2=1$','$G_x=-2xz=0$','$G_y=0$','$G_z=z^2=0$'][n],
      text:['原面片还缺三块平面。','橙色面位于 $x=0$，第一分量为零。','橙色面位于 $y=0$，第二分量恒为零。','最后一面位于 $z=0$，第三分量也为零。'][n]+' 圆弧边缘落在相应坐标面上。'}
  }
}
const wedge:Model={
  title:'倾斜顶盖让左右两侧高度不同',angle:[-18,21],initial:[55,0],action:'选择对称面',labels:['左右比较','前后比较'],
  build(n,mode){
    const s=scene(),x=n/100,y=Math.sqrt(1-x*x)*.65
    patch(s,0,1,'sky',0,true)
    surface(s,'jade',(u,v)=>{
      const [a,b]=unitAngles(v)
      return [a,b,(1-a)*u]
    },wet)
    surface(s,'jade',(u,v)=>{
      const [a,b]=unitAngles(v)
      return [u*a,u*b,1-u*a]
    },wet)
    stroke(s,arc(0,2*PI,80).map(t=>[Math.cos(t),Math.sin(t),1-Math.cos(t)]),'jade',1.6)
    for(const k of [-1,1]){
      const a=mode?x:k*x,b=mode?k*y:y
      const hue=k<0?'sky':'sand'
      stroke(s,[[a,b,0],[a,b,1-a]],hue,3.7,{through:true})
      pin(s,[a,b,1-a],hue)
    }
    markAxis(s,0,2,'z')
    axis(s,[0,0,0],[1.35,0,0],'x')
    axis(s,[0,0,0],[0,1.35,0],'y')
    return {s,label:'横坐标绝对值',display:fixed(x),max:100,math:'$h_1='+fixed(mode?1-x:1+x)+',\\ h_2='+fixed(1-x)+'$',
      text:mode?'只把纵坐标变号，顶盖高度不变，因此关于纵坐标的奇函数可以消去。':'把横坐标变号，两柱高度通常不同。先沿高度积完，在水平圆盘上才能再用左右对称。'}
  }
}

const pairedAxis:Model={
  title:'同一条竖线绕横轴和纵轴各转一圈',angle:[-32,22],initial:[65,0],
  action:'选择旋转轴',labels:['绕横轴','绕纵轴'],
  build(n,m){
    const s=scene(),x=n/100,h=Math.cbrt(x)
    if(m===0){
      surface(s,'jade',(u,v)=>polar(u,2*PI*v,u**3),wet)
      patch(s,x,h,'sand',0,true)
      stroke(s,[[0,0,x],[h,0,x]],'ink',2.3,{through:true})
      markAxis(s,0,1.23,'x')
    }else{
      surface(s,'jade',(u,v)=>polar(u**3,2*PI*v,u),wet)
      surface(s,'sky',(u,v)=>polar(1,2*PI*v,u),{...wet,uLines:0,vLines:16})
      if(n>0)surface(s,'sand',(u,v)=>polar(x,2*PI*v,h*u),{...wet,glass:false})
      rim(s,x,h,'sand')
      rim(s,x,0,'sand')
      stroke(s,[[x,0,0],[x,0,h]],'ink',2.3,{through:true})
      markAxis(s,0,1.23,'y')
    }
    return {s,label:'竖条位置 x',max:100,display:fixed(x),
      math:m?'$2\\pi x\\sqrt[3]x\\approx '+fixed(2*PI*x*h,4)+'$':'$\\pi x^{2/3}\\approx '+fixed(PI*h*h,4)+'$',
      text:'为看清形状，示例取 $a=1$ 并将转轴竖直放置。'+(m?'同一条竖线平行于转轴，转出薄壳。半径为横坐标，高为函数值。':'竖线垂直于转轴，转出圆盘，圆盘半径为函数值。')+' 读数还要乘厚度 $dx$。'}
  }
}
Object.assign(firstSolids,Object.fromEntries(Object.entries(revolving).map(([id,spec])=>[id,revolve(spec)])),{
  'p1-2025-20':cone,'p1-2022-19':octant,'p1-2023-19':wedge,'p2-2013-16':pairedAxis,'p3-2013-16':pairedAxis
})

// Each plane is spanned by the intersection direction and its in-plane perpendicular.
const combine=(a:Vec,x:number,b:Vec,y:number):Vec=>[a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y]
const cross=([a,b,c]:Vec,[x,y,z]:Vec):Vec=>[b*z-c*y,c*x-a*z,a*y-b*x]
const inner=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const normalize=(a:Vec)=>a.map(v=>v/Math.hypot(...a)) as Vec
export const spanOptions:Vec[]=[[3,3,4],[3,5,10],[-1,1,2],[1,5,8]]
export const planeNormals:Vec[]=[[-1,5,-3],[5,7,-5]]
const pathDirection=normalize(spanOptions[3])
const origin:Vec=[0,0,0]
export function onPlane(k:number,u:number,v:number){
  return combine(pathDirection,u,normalize(cross(planeNormals[k],pathDirection)),v)
}
export const spanResidual=(m:number,k:number)=>planeNormals.map(n=>inner(n,spanOptions[m])*k)
const spanMeet:Model={
  title:'一个向量能同时落在两个平面内吗',angle:[-91,39],initial:[10,0],
  action:'四个选项的方向',labels:['A','B','C','D'],
  build(n,m){
    const s=scene(),k=n/10
    const offsets=spanResidual(m,k)
    const point=combine(spanOptions[m],k,origin,0)
    for(const j of [0,1]){
      const hue=j?'sky':'jade'
      surface(s,hue,(u,v)=>onPlane(j,(2*u-1)*12,(2*v-1)*6.5),{u:8,v:4,uLines:2,vLines:1,glass:true})
      if(offsets[j]){
        const normal=planeNormals[j]
        const foot=combine(point,1,normal,-offsets[j]/inner(normal,normal))
        stroke(s,[point,foot],hue,2,{dash:true,through:true})
        pin(s,foot,hue,undefined,3)
      }
    }
    stroke(s,[onPlane(0,-13,0),onPlane(0,13,0)],'ink',2.3,{through:true})
    stroke(s,[origin,point],'sand',3.4,{through:true})
    pin(s,origin,'ink','O',2.5)
    pin(s,point,'sand',n===0?undefined:'γ',4.4)
    return {s,label:'向量系数 k',display:fixed(k),min:-10,max:10,
      math:'$n_1^T\\gamma='+fixed(offsets[0])+',\\ n_2^T\\gamma='+fixed(offsets[1])+'$',
      presets:[[-10,'反向'],[0,'零向量'],[10,'原方向']],
      text:n===0?'零向量在两个平面上。要判断整个选项，还必须检查非零倍数。':m===3?'两个内积都为零。改变系数，橙色线段始终沿着两面的交线。':'橙色点'+(offsets[0]?'不在第一组张成的平面上。':'不在第二组张成的平面上。')+'虚线连到它在相应平面内的垂足。若视角重合，可拖动画面再看。'}
  }
}

export function cylinderPoint(t:number,a:number,r=1/Math.sqrt(6),diagonal=false):Vec{
  const x=r*Math.cos(a),y=r*Math.sin(a)
  if(diagonal)return [x,y,t]
  return [x/Math.SQRT2+y/Math.sqrt(6)+t/Math.sqrt(3),-x/Math.SQRT2+y/Math.sqrt(6)+t/Math.sqrt(3),-2*y/Math.sqrt(6)+t/Math.sqrt(3)]
}
const cylinderAxis:Model={
  title:'沿零特征值方向移动，截圆的大小不变',angle:[-27,12],initial:[34,0],
  action:'选择坐标系',labels:['原坐标','主轴坐标'],
  build(n,m){
    const s=scene(),t=n/100,r=1/Math.sqrt(6)
    const at=(z:number,v:number,f=1)=>cylinderPoint(z,2*PI*v,r*f,!!m)
    const target=at(t,.11)
    surface(s,'jade',(u,v)=>at(2*u-1,v),wet)
    for(const z of [-1,1,t])stroke(s,arc(0,1,88).map(u=>at(z,u)),z===t?'sand':'jade',z===t?2.2:1.2)
    surface(s,'sand',(u,v)=>at(t,v,u),{u:2,v:64,rim:false})
    stroke(s,[at(t,0,0),target],'ink',2,{through:true})
    stroke(s,[at(-1.25,0,0),at(1.25,0,0)],'sky',2.2,{through:true})
    pin(s,at(1.25,0,0),'sky',m?'y₃':'e')
    pin(s,at(t,0,0),'ink')
    pin(s,target,'sand',undefined,4)
    return {s,label:'轴向位移',min:-100,max:100,display:fixed(t),
      math:m?'$-6(y_1^2+y_2^2)=-1$':'$x_1+x_2+x_3\\approx '+fixed(t*Math.sqrt(3),4)+'$',
      text:(m?'正交旋转以后，轴在第三个坐标方向。':'橙色截面垂直于 $(1,1,1)^T$。')+'沿轴移动，二次型仍取负一，半径仍为 $1/\\sqrt6$。图中只画出一段圆柱面。'}
  }
}
Object.assign(firstSolids,{
  'p1-2023-07':spanMeet,'p2-2023-10':spanMeet,'p3-2023-07':spanMeet,'p1-2026-07':cylinderAxis
})

function shiftedPlane(same:boolean):Model{
  return {
    title:'平移第三张平面，交线怎样变化',initial:[same?0:75,0],angle:[-27,34],
    labels:['三个平面','水平截面'],action:'观察角度',
    build(k,m){
      const c=k/100
      const s=scene(),z=1.07
      const points=planeIntersections(c)
      const cut=(a:number,b:number):Vec=>[a,b,0]
      const span=1.25,diag=span-Math.abs(c)/2
      const strips:[Hue,(t:number,z:number)=>Vec][]=[
        ['sky',(t,z)=>[0,span*t,z]],['jade',(t,z)=>[span*t,0,z]],
        ['rose',(t,z)=>[c/2+diag*t,c/2-diag*t,z]]
      ]
      for(const [color,v] of strips){
        if(!m)surface(s,color,(a,b)=>v(2*a-1,(2*b-1)*z),{u:4,v:8,glass:true,rim:true})
        stroke(s,[v(-1,0),v(1,0)],color,m?2.8:1.4,{through:!!m})
      }
      if(m){
        pin(s,[0,span,0],'sky','x=0')
        pin(s,[span,0,0],'jade','y=0')
        pin(s,strips[2][1](-1,0),'rose','x+y=c')
      }else{
        for(const [x,y] of points)stroke(s,[[x,y,-z],[x,y,z]],'sand',3.1,{through:true})
      }
      for(const [x,y] of points)pin(s,cut(x,y),'sand',undefined,4.3)
      s.extent=[[-span,-span,0],[span,span,0],[span,-span,0],[-span,span,0]]
      return {s,math:'$r(A)=2,\\quad r(\\bar A)='+(c===0?2:3)+'$',
        label:'平面 x + y = c',display:'c = '+fixed(c),min:-100,max:100,step:5,
        text:'取 $x=0$、$y=0$ 和 $x+y=c$。'+(c===0?'三平面共用整条 $z$ 轴，截面中只有一个交点。第三行等于前两行之和，增广列也成立。':'截面中的三个交点不同，沿 $z$ 轴延伸得到三条平行交线。第三个方程的左侧仍是前两个的和，右侧却不等于零。')+(same===(c===0)?' 此时与原图位置关系一致。':' 这是移动后的情形，按复原可回到原题。'),
        presets:[[-75,'向后移'],[0,'共线'],[75,'向前移']]}
    }
  }
}
Object.assign(firstSolids,{'p1-2019-06':shiftedPlane(false),'p1-2024-05':shiftedPlane(true)})
