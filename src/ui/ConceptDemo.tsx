import {useState} from 'react'
import {Axes,DemoFrame,green,blue,gold,grid,muted,curve,decimal} from './demos/Frame'

export const conceptTitles={polar:'移动一条扇环',mle:'把数据固定，让参数变化',hessian:'沿不同的方向离开驻点'}
function PolarBand(){
  const [n,set]=useState(5)
  const r=n/4,h=.25,theta=Math.PI/3
  const area=theta*h*(r+h/2)
  const a=r*51,b=(r+h)*51
  const coord=(z:number)=>z/2+' '+(-z*Math.sin(theta))
  return <DemoFrame title={conceptTitles.polar} desc="半径增大时，同样厚、同样角度的细带面积变大" label="内半径 r" init={5} min={0} max={10} value={n} valueText={decimal(r)} set={set}
    caption={'$S=\\frac{\\pi}6[(r+0.25)^2-r^2]$'}
    detail={'角宽为 $\\pi/3$，厚度为 $0.25$。这条带的面积约为 $'+area.toFixed(3)+'$。向外移，带宽不变，弧长增加。'}>
    <Axes x={75} y={166}/>
    <g transform="translate(75 166)">
      {[.5,1,1.5,2,2.5,2.75].map(u=><path key={u} d={'M'+(u*51)+' 0A'+u*51+' '+u*51+' 0 0 0 '+coord(u*51)} stroke={grid} fill="none"/>)}
      <path d="M0 0L75 -129.904" fill="none" stroke={blue} strokeWidth="1.7"/>
      <path d={'M'+a+' 0L'+b+' 0A'+b+' '+b+' 0 0 0 '+coord(b)+'L'+coord(a)+'A'+a+' '+a+' 0 0 1 '+a+' 0Z'} stroke={green} strokeWidth="1.7" fill={green} fillOpacity=".36"/>
      <path d={'M0 0H'+a} stroke={gold} strokeWidth="2.7"/>
      <text x={a/2} y="19" fill={gold} textAnchor="middle">r</text>
      <path d={'M'+(a+7)*.81+' '+(-(a+7)*.59)+'L178 -78h25'} stroke={green} fill="none"/>
      <text x={182} y={-87} fill={green} textAnchor="middle">扇环</text>
      <text x={58} y={-136} fill={blue} textAnchor="end">π / 3</text>
    </g>
  </DemoFrame>
}
function Sector(){
  const [a,set]=useState(65)
  const r=Math.PI*a/180,theta=Math.SQRT1_2
  return <DemoFrame title="从原点扫过积分区域" desc="上方四分之一圆扇形，角度从四十五度到一百三十五度" label="射线方向 θ" min={45} max={135} value={a} valueText={a+'°'} set={set} init={65}
    caption={'$0\\le r\\le\\sqrt{2}$'} detail="从右边界扫到左边界，每个方向都从原点开始，在同一个圆上停下。">
    <Axes y={166} top={5}/>
    <g transform="translate(168 166)">
      <path d="M-128 0 A128 128 0 0 1 128 0" stroke={muted} fill="none" strokeDasharray="4 4"/>
      <path d={'M0 0L'+(128*theta)+' '+(-128*theta)+'A128 128 0 0 0 '+(-128*theta)+' '+(-128*theta)+'Z'} fill={green} fillOpacity=".16" stroke={green} strokeWidth={2}/>
      <path d="M-90.51 -90.51V0 M90.51 -90.51V0" stroke={muted} strokeDasharray="3 4"/>
      <text x={-96} y={-98} textAnchor="end">(−1, 1)</text><text x={96} y={-98}>(1, 1)</text>
      <text x={94} y={-39} fill={green}>y = x</text><text x={-94} y={-39} fill={green} textAnchor="end">y = −x</text>
      <g transform={'rotate('+-a+')'}><line x1={0} x2={128} y1={0} y2={0} stroke={gold} strokeWidth={2.7}/><circle cx={128} cy={0} r={4.5} fill={gold}/></g>
      <path d={'M30 0A30 30 0 0 0 '+30*Math.cos(r)+' '+(-30*Math.sin(r))} stroke={gold} fill="none"/>
      <circle r="3" fill={gold}/><text x={-9} y={17}>O</text>
    </g>
  </DemoFrame>
}
function Toss(){
  const [n,set]=useState(40)
  const p=n/100
  const f=(u:number)=>u**3*(1-u)**2
  const point=(u:number):[number,number]=>[40+250*u,165-f(u)*3650]
  const [x,y]=point(p)
  return <DemoFrame title={conceptTitles.mle} desc="出现指定三正两反序列的概率在正面概率零点六时达到最高" label="正面概率 p" min={0} max={100} value={n} set={set} valueText={p.toFixed(2)} init={40}
    caption={'$L(p)='+f(p).toFixed(5)+'$'} detail={n===60?'当前正好在最高点。向任意一侧小幅移动，似然都会下降。':'图上每一点对应一种对硬币的猜测。试着把圆点移到最高处。'}>
    <Axes x={40} y={165} xname="p" yname="L(p)"/>
    <path d="M190 165V38.86H40" stroke={muted} fill="none" strokeDasharray="4 4"/>
    <path d={curve(120,point)} stroke={green} fill="none" strokeWidth={2.6}/>
    <line x1={x} x2={x} y1={y} y2={165} stroke={gold} strokeWidth={2}/>
    <circle cx={x} cy={y} r={5.4} fill={gold}/>
    {[0,.6,1].map(u=><text key={u} x={point(u)[0]} y={185} textAnchor="middle">{u}</text>)}
  </DemoFrame>
}
function Life(){
  const [k,set]=useState(2)
  const times=[1,3,4,6,8]
  const stop=times[k-1],sum=times.reduce((s,v)=>s+Math.min(v,stop),0)
  return <DemoFrame title="哪些时间要加进似然" desc="五个元件的观测区间。圆点为失效，竖线为试验结束时仍在工作" label="失效数 k" min={1} max={5} value={k} set={set} init={2}
    caption={'$S='+times.map(t=>Math.min(stop,t)).join('+')+'='+sum+'$'}
    detail={'用五件元件做示例。实心点记录失效，短竖线记录停止观察。估计的平均寿命为 $'+sum+'/'+k+(sum%k?'\\approx ':'=')+decimal(sum/k)+'$。'}>
    {times.map((t,i)=>{
      const x=43+Math.min(stop,t)*32,y=48+27*i
      return <g key={t}>
        <text x={17} y={y+4}>{i+1}</text>
        <path d={'M43 '+y+'H'+x} stroke={i<k?green:blue} strokeWidth={3}/>
        {i<k?<circle cx={x} cy={y} r={4.5} fill={green}/>:<path d={'M'+x+' '+(y-6)+'v12'} stroke={blue} strokeWidth={3}/>}
      </g>
    })}
    <line x1={43+32*stop} x2={43+32*stop} y1={30} y2={169} stroke={gold} strokeDasharray="3 3"/>
    <text x={43+32*stop} y={20} textAnchor="middle" fill={gold}>停止</text>
    {[0,1,2,3,4,5,6,7,8].map(t=><text key={t} x={43+32*t} y={186} textAnchor="middle">{t}</text>)}
  </DemoFrame>
}
function Saddle(){
  const [a,set]=useState(135)
  const theta=Math.PI*a/180
  const c=1+2*Math.sin(theta*2)
  const color=Math.abs(c)<1e-6?gold:c>0?green:blue
  return <DemoFrame title={conceptTitles.hessian} desc="同一个二次函数沿不同方向的截面可以开口向上或向下" label="方向角" min={0} max={180} value={a} valueText={a+'°'} set={set} init={135}
    caption={'$f(t\\cos\\theta,t\\sin\\theta)='+ (Math.abs(c)<1e-6?'0':decimal(c,3)+'t^2')+'$'} detail="左边选一条过原点的直线，右边看这条线上的函数值。试试 45° 和 135°，比较原点两侧的高低。">
    <Axes x={83} right={158} y={105} top={32} bottom={175} left={9}/>
    <circle cx={83} cy={105} r={58} stroke={grid} strokeWidth={1.5} fill="none"/>
    <g transform={'translate(83 105) rotate('+-a+')'}>
      <path d="M-63 0H63" stroke={color} strokeWidth={2.3} />
      <circle r={4} cx={58} fill={color}/>
    </g>
    <Axes x={244} left={172} right={321} y={105} top={32} bottom={175} xname="t" yname="f"/>
    <path d={curve(60,u=>[244+60*(2*u-1),105-22*c*(2*u-1)**2])} fill="none" strokeWidth={2.8} stroke={color}/>
    <text x={83} y={18} textAnchor="middle">平面方向</text><text x={244} y={18} textAnchor="middle">沿直线的截面</text>
  </DemoFrame>
}
const examples:Record<string,()=>React.JSX.Element>={polar:PolarBand,mle:Toss,hessian:Saddle,'p2-2026-17':Sector,'p1-2026-22':Life,'p3-2026-22':Life}
export const hasConceptDemo=(id:string)=>Object.hasOwn(examples,id)
export function ConceptDemo({id}:{id:string}){
  const Plot=Object.hasOwn(examples,id)?examples[id]:null
  return Plot?<Plot/>:null
}
