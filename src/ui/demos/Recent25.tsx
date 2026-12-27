import {useState} from 'react'
import {Axes,green,blue,gold,decimal} from './Frame'
import {box,Diagram,Guideline,Key,Net,Point,region,Slide,Stroke,Tabs} from './Diagram'
import {alongRay,fourSlopes,iterate,splitArea,trialLimit} from './models25'

export function Fractions(){
  const [n,set]=useState(75)
  const x=n/100,v=splitArea(x),b=box(0,1,0,.58,32,288,25,167)
  const rows=[()=>0,(x:number)=>splitArea(x).a,
    (x:number)=>splitArea(x).height-splitArea(x).c,(x:number)=>splitArea(x).height]
  return <Diagram title="把一块面积分成三种原函数" description="拖动积分上限，三条色带的高度之和等于原分式。"
    caption={'从 0 积到 '+x.toFixed(2)+'，面积为 $'+decimal(v.area,5)+'$'}
    note={'记 $Q=(x-1)^2+1$。三层高度分别是 $1/[5(x+1)]$、$-Q\'/(10Q)$ 和 $2/(5Q)$。前两层给出对数，最后一层要保留下端的 $\\arctan(-1)$。'}
    legend={<><Key color={blue}>一次因子</Key><Key color={gold}>凑出导数</Key><Key>反正切</Key></>}
    controls={<Slide label="积分上限" value={n} set={set} max={100} display={x.toFixed(2)}/>} reset={()=>set(75)}>
    <Axes x={b.X(0)} y={b.Y(0)} yname="" bottom={174}/>
    {[blue,gold,green].map((color,j)=><g key={color}>
      <path d={region([...b.graph(rows[j],0,x),...b.graph(rows[j+1],0,x).reverse()])} fill={color} opacity=".34"/>
      <Stroke pts={b.graph(rows[j+1])} color={color} width={1.9}/>
    </g>)}
    <Guideline pts={[b.at(x,0),b.at(x,v.height)]}/>
    <Point xy={b.at(x,v.height)}/>
    <text x={b.left} y="191" textAnchor="middle">0</text><text x={b.right} y="191" textAnchor="middle">1</text>
  </Diagram>
}

export function Ratio(){
  const [k,choose]=useState(15),[n,set]=useState(10)
  const u=k/10,y=n/10,r=alongRay(u,y),b=box(0,3,0,1.8,34,274,26,170)
  return <Diagram title="沿射线移动，为什么函数值不变" description="在第一象限沿着过原点的射线移动，横纵坐标之比不变，偏导数随纵坐标改变。"
    caption={'$g('+decimal(r.x)+','+decimal(y)+')='+decimal(r.g,3)+'$'}
    note={'此处 $g_x\\approx '+decimal(r.gx,3)+'$。固定 $u$ 改动 $y$，点沿同一条线走。让 $u=1$，就回到已知条件所在的对角线。图中用求出的函数验算。'}
    legend={<><Key>当前比值</Key><Key color={blue} dash>对角线</Key></>}
    controls={<>
      <Slide label="比值 x / y" min={4} max={24} value={k} set={choose} display={u.toFixed(1)}/>
      <Slide label="纵坐标 y" min={2} max={12} value={n} set={set} display={y.toFixed(1)}/>
    </>} reset={()=>{choose(15);set(10)}}>
    <Net area={b} x={[1,2,3]} y={[.5,1,1.5]}/>
    <Axes x={34} y={170}/>
    <Guideline pts={[b.at(0,0),b.at(1.8,1.8)]} color={blue}/>
    <Stroke pts={[b.at(0,0),b.at(u*Math.min(1.8,3/u),Math.min(1.8,3/u))]}/>
    <Guideline pts={[b.at(0,y),b.at(r.x,y),b.at(r.x,0)]}/>
    <Point xy={b.at(r.x,y)} color={gold}/>
    <text className="outlined" x={b.X(r.x)+9} y={b.Y(y)+15}>P</text>
    {[1,2,3].map(i=><text key={i} x={b.X(i)} y="188" textAnchor="middle">{i}</text>)}
  </Diagram>
}

export function Secants(){
  const [n,set]=useState(35)
  const h=n/100,slopes=fourSlopes(h),b=box(-1.45,1.45,-.15,1.85,24,312,23,162),f=(x:number)=>x*x
  const us=[-.75-h,-.75,0,.75,.75+h]
  return <Diagram title="两端取极限，保留中间的严格不等号" description="在一条抛物线上缩短两端小区间，两个中间区间保持不变。"
    caption={'四段斜率依次为 $'+slopes.map(x=>decimal(x)).join(',\\;')+'$'}
    note={'用 $f(x)=x^2$ 演示。中间分点固定在 0，外侧区间宽度减到 0 时改画两条切线。一般证明中，取极限只能保证两端的 $\\leq$，中间的 $<$ 保留下来。'}
    legend={<><Key color={gold}>两端趋向切线</Key><Key>固定的两段</Key></>}
    controls={<Slide label="外侧区间宽 h" value={n} set={set} max={55} display={h.toFixed(2)}/>} reset={()=>set(35)}>
    <Axes x={168} y={b.Y(0)} yname="" xname="" bottom={170}/>
    <Stroke pts={b.graph(f,-1.34,1.34)} color={blue} width={1.6}/>
    {[-.75,.75].map((x,i)=><g key={x}>
      <Guideline pts={[b.at(x,0),b.at(x,f(x))]}/>
      <Stroke pts={b.graph(t=>f(x)+(t-x)*slopes[i?3:0],x-(i?.24:Math.max(h,.24)),x+(i?Math.max(h,.24):.24))} color={gold}/>
      <text x={b.X(x)} y="186" textAnchor="middle">{i?'v':'u'}</text>
    </g>)}
    <Stroke pts={us.slice(1,4).map(x=>b.at(x,f(x)))}/>
    {us.map((x,i)=><Point key={i} xy={b.at(x,f(x))} color={i===0||i===4?gold:green}/>)}
    <text x="168" y="186" textAnchor="middle">w</text>
  </Diagram>
}

export function Nilpotent(){
  const [at,change]=useState(2),[k,set]=useState(2)
  const c=[-.5,0,.5][at],b=box(0,5,-2,4,32,289,21,164)
  const a=iterate(c,k)
  return <Diagram title="同一个方向，每次再走一步" description="画出向量的第一和第三分量。两条折线平行，每次迭代各分量都增加同一个量。"
    caption={'$A^{'+k+'}\\alpha=('+[a.s,a.t,a.u].map(v=>decimal(v)).join(',')+')^T$'}
    note={'在 $a=3$ 下取 $\\alpha=(1,1,1+c/2)^T$。每次乘 $A$，三个分量都增加 $c$，因为 $(A-I)^2=O$。'+(c===0?'此时增量为零，违反题设的非零要求。':'改选零增量，看哪条条件失效。')}
    legend={<><Key>第一、二分量</Key><Key color={gold}>第三分量</Key></>}
    controls={<><Tabs label="每步增量" options={['−0.5','0','+0.5']} value={at} set={change}/>
      <Slide label="乘 A 的次数" value={k} min={1} max={5} set={set}/></>} reset={()=>{change(2);set(2)}}>
    <Net area={b} x={[1,2,3,4,5]} y={[-2,-1,1,2,3,4]}/><Axes x={b.X(0)} y={b.Y(0)} xname="n" yname="" bottom={171} left={24}/>
    {(['s','u'] as const).map((key,j)=>{
      const pts=Array.from({length:k+1},(_,i)=>b.at(i,iterate(c,i)[key]))
      return <g key={key}><Stroke pts={pts} color={j?gold:green} dash={!!j}/>{pts.map((p,i)=><Point key={i} xy={p} color={j?gold:green} r={j?3.1:4.2}/>)}</g>
    })}
    {[0,1,2,3,4,5].map(i=><text key={i} x={b.X(i)} y="187" textAnchor="middle">{i}</text>)}
    {[-2,0,2,4].map(y=><text key={y} x="20" textAnchor="end" y={b.Y(y)+4}>{y}</text>)}
  </Diagram>
}

export function ReverseLimit(){
  const [m,slope]=useState(5),[n,set]=useState(8)
  const h=n/100,b=box(-.28,.28,-6,1,35,293,28,172),f=(x:number)=>trialLimit(m,x)
  return <Diagram title="换一条切线，观察商的极限" description="用连续函数族试代，改变零点切线斜率，看左右两侧的商趋向哪一条水平线。"
    caption={'左侧 $'+decimal(f(-h),4)+'$，右侧 $'+decimal(f(h),4)+'$'}
    note={'用 $f(x)=2+mx$ 试探，极限为 $2-m$。只有 $m=5$ 才能得到题设的 $-3$。数值仅作示意。正式推导要先求出一阶展开，不能预设可导。'}
    legend={<><Key>原商</Key><Key color={gold} dash>目标 −3</Key></>}
    controls={<><Slide label="试探斜率 m" value={m} min={3} max={7} set={slope}/>
      <Slide label="两侧距离 h" value={n} min={1} max={25} set={set} display={h.toFixed(2)}/></>} reset={()=>{slope(5);set(8)}}>
    <Axes x={b.X(0)} y={b.Y(0)} yname="" xname="x"/>
    <Guideline pts={[b.at(-.28,-3),b.at(.28,-3)]} color={gold}/>
    <text x="26" y={b.Y(-3)+4} textAnchor="end">−3</text>
    <Stroke pts={b.graph(f,-.27,.27)}/>
    <Point open xy={b.at(0,2-m)}/>
    {[-h,h].map(v=><Point key={v} color={gold} xy={b.at(v,f(v))}/>)}
  </Diagram>
}
