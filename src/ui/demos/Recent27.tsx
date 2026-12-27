import {useState} from 'react'
import {Axes,blue,gold,green,grid,decimal} from './Frame'
import {angle,box,Diagram,Guideline,Key,Point,region,site,Slide,Stroke,Tabs,trace} from './Diagram'
import {accumulate,capSlice,evenBowl,implicitRatio,insideArea,offsetDisk,rate,sameEnds,signGap,washer} from './models27'

const pi=Math.PI
export function FlatSpot(){
  const [index,select]=useState(1),[n,set]=useState(35)
  const a=index-1,t=n/100,b=box(-.6,.6,-.24,.62,28,298,23,173)
  const x=(t:number)=>signGap(a,t,0),y=(t:number)=>signGap(a,0,t)
  return <Diagram title="二阶判别失效时，沿两条轴观察" description="经过原点沿横轴取值与沿纵轴取值的增量。参数为零时，一条截线在原点附近非常平坦，但仍向上。"
    caption={'沿 $x$ 轴差值 $'+decimal(x(t),5)+'$，沿 $y$ 轴差值 $'+decimal(y(t),4)+'$'}
    note={'先令 $b=-a$。'+(a===0?'此时二阶判别式为零，但实际差值是 $e^{-x}(x^4+y^2)$，原点外恒正。':a<0?'因为 $e^x-1-x\\ge0$，不仅两条轴，所有方向的差值都为正。':'沿两轴出现异号差值，排除了极值。把距离调小，沿横轴的二次项会压过四次项。')}
    legend={<><Key>沿 x 轴</Key><Key color={gold}>沿 y 轴</Key></>}
    controls={<><Tabs label="驻点参数 a" options={['a = −1','a = 0','a = 1']} value={index} set={select}/>
      <Slide label="离原点的距离" min={5} max={55} value={n} set={set} display={t.toFixed(2)}/></>} reset={()=>{select(1);set(35)}}>
    <Axes x={b.X(0)} y={b.Y(0)} yname="增量" xname="t"/>
    <Stroke pts={b.graph(x)}/><Stroke pts={b.graph(y)} color={gold}/>
    <Guideline pts={[b.at(t,-.24),b.at(t,.56)]}/>
    <Point xy={b.at(t,x(t))}/><Point xy={b.at(t,y(t))} color={gold}/>
    <text x={b.X(t)} textAnchor="middle" y="190">{t.toFixed(2)}</text>
  </Diagram>
}

export function QuarterBall(){
  const [k,set]=useState(6)
  const y=k/10,s=capSlice(y),p=site(35,62),q=site(248,63),R=104,r=67*s.r
  const outline=trace(68,t=>p(R,-pi/2*t))
  const half=trace(80,t=>q(r,-pi*t))
  return <Diagram title="从侧面看补面，再垂直于 y 轴切开" description="球心在高度一，左图是 yz 平面里的右下四分之一圆盘。向右移动切线，右侧半圆截面不断缩小。"
    caption={'半圆面积 $'+decimal(s.section,3)+'$，顶盖条带的通量密度 $'+decimal(s.top,3)+'$'}
    note={'球壳外法向朝下。顶盖 $z=1$ 朝上，有通量。侧面 $y=0$ 朝负方向，通量为零。固定 $y$ 后，体积分里的 $y$ 乘半圆面积，顶盖上的 $y$ 则乘直径。'}
    controls={<Slide label="截面位置 y" value={k} set={set} max={10} display={y.toFixed(1)}/>} reset={()=>set(6)}
    legend={<><Key>球内截面</Key><Key color={blue}>顶盖</Key><Key color={gold}>侧视的切线</Key></>}>
    <path d={region([[35,62],...outline])} fill={green} opacity=".13"/>
    <Stroke pts={outline}/><Stroke pts={[[35,62],[139,62]]} color={blue}/>
    <Stroke pts={[[35,62],[35,166]]} color={grid}/>
    <path d="M83 59V30l-4 6m4-6l4 6M34 109H12l6 -4m-6 4l6 4" stroke={blue} strokeWidth="1.6" fill="none"/>
    <text x="93" y="33">z = 1</text><text x="17" y="184">y = 0</text>
    <Stroke pts={[[35+y*R,62],[35+y*R,62+R*s.r]]} color={gold} width={3}/>
    <Point xy={[35+y*R,62]} color={gold}/><text x="145" y="63">y</text>
    <text x="248" y="29" textAnchor="middle">固定 y</text>
    <path d={region(half)} fill={green} opacity=".24"/>
    <Stroke pts={half} color={green}/>
    <Stroke pts={[[248-r,63],[248+r,63]]} color={blue}/>
    <Guideline pts={[[248,63],[248,63+r]]}/>
    <text x="248" y="164" textAnchor="middle">半径 {decimal(s.r,3)}</text>
  </Diagram>
}

export function EndSigns(){
  const [i,change]=useState(0)
  const b=i===0?box(0,1,-.064,.064):i===1?box(0,1,-.35,.63):box(0,.5,-.14,.02)
  const left=(3-Math.sqrt(3))/6,right=1-left
  const f=(x:number)=>sameEnds(x)[(['f','d','h'] as const)[i]]
  const points=i===2?[0,1/3,.5]:[left,right]
  const titles=['两端同向，中间有一高一低','两个零点之间再找一条水平切线','乘以平方，让左端点也成为零点']
  return <Diagram title="从同号端点一路找到辅助函数" description="以三次多项式为例，从内部极值过渡到一阶导数的零点，最后看辅助函数的两个零点。"
    caption={titles[i]}
    note={'以 $f=x(x-1/2)(x-1)$ 演示。'+['两端斜率都是正的，且函数值相等。最大、最小值都只能在内部取得。','两处极值点给出两个导数零点。用罗尔定理得到 $f^{\\prime\\prime}(\\xi)=0$，这里 $\\xi=1/2$。','只看 $[0,1/2]$。令 $H=x^2f^{\\prime\\prime}$，两端为零。$H^{\\prime}(1/3)=0$ 就给出第二问的点。'][i]}
    controls={<Tabs label="转换函数" value={i} set={change} options={['f','f′','H']}/>} reset={()=>change(0)}>
    <Axes x={b.left} y={b.Y(0)} yname="" xname=""/>
    <Stroke pts={b.graph(f)}/>
    {i===0&&[0,1].map(x=><Stroke color={blue} key={x} pts={b.graph(t=>.5*(t-x),x-.065,x+.065)}/>)}
    {(i===0?[left,right]:i===1?[.5]:[1/3]).map(x=><g key={x}>
      <Stroke pts={[[b.X(x)-34,b.Y(f(x))],[b.X(x)+34,b.Y(f(x))]]} color={gold}/>
      <Point xy={b.at(x,f(x))} color={gold}/>
    </g>)}
    {points.map(x=><Point key={x} xy={b.at(x,f(x))} color={i===1?blue:green} r={3.5}/>)}
    <text x={b.left} y="194">0</text><text x={b.right} y="194" textAnchor="end">{i===2?'1/2':'1'}</text>
  </Diagram>
}

export function Implicit(){
  const [left,switchSide]=useState(1),[k,set]=useState(10)
  const h=(left?1:-1)*k/100,x=1+h,r=implicitRatio(x)
  const b=box(.78,1.22,-.7,.6,28,292,21,173)
  return <Diagram title="两个量一起趋零，谁变得更快" description="分子与分母两条曲线都经过横坐标为一的零点。看同一横坐标处的两条割线，比较斜率。"
    caption={'分子、分母之比约为 $'+decimal(r.quotient,5)+'$'}
    note={'当前两条割线的斜率分别为 $'+decimal(r.top/h,3)+'$ 和 $'+decimal(r.bottom/h,3)+'$。趋近 1 时，前者趋于 $-1$，后者趋于 $-1-5/3$。两者相除就得到 $3/8$。'}
    controls={<><Tabs label="趋近方向" options={['左侧','右侧']} value={left} set={switchSide}/>
      <Slide label="距离 |x − 1|" value={k} min={1} max={18} set={set} display={Math.abs(h).toFixed(2)}/></>} reset={()=>{switchSide(1);set(10)}}
    legend={<><Key>分子</Key><Key color={gold}>分母</Key></>}>
    <Axes x={b.X(1)} y={b.Y(0)} yname="" xname="x"/>
    <Guideline pts={[b.at(x,-.7),b.at(x,.6)]}/>
    {(['top','bottom'] as const).map((key,i)=><g key={key}>
      <Stroke pts={b.graph(t=>implicitRatio(t)[key],.8,1.2)} color={i?gold:green}/>
      <Guideline pts={b.graph(t=>(t-1)*r[key]/h,.83,1.17)} color={blue}/>
      <Point xy={b.at(x,r[key])} color={i?gold:green}/>
    </g>)}
    <Point xy={b.at(1,0)} open/><text x={b.X(1)+9} y={b.Y(0)-9}>1</text>
    <text x={b.X(x)} y="192" textAnchor="middle">{x.toFixed(2)}</text>
  </Diagram>
}

export function Squeeze(){
  const [mode,select]=useState(0),[n,set]=useState(65),x=n/100
  const b=box(0,1,0,mode?8:16,25,301,18,164)
  const lower=(z:number)=>mode?1+2*z:2,upper=(z:number)=>(mode?1:2)*Math.exp(2*z),middle=mode?accumulate:rate
  return <Diagram title="先夹住导数，再同步累积三块面积" description="导数上下界与中间的导数曲线，从零积到同一个位置并都加上一，得到函数值的上下界。"
    caption={'$'+decimal(lower(x),3)+'\\le '+decimal(middle(x),3)+'\\le '+decimal(upper(x),3)+'$'}
    note={mode?'三条曲线现在都从 1 出发。中间画的是导数从 0 到当前位置的数值积分再加 1。下界变成直线，上界仍是指数函数。':'下界来自 $1+2x\\le e^{2x}$，上界来自 $1+2x\\ge1$。固定右端点，三块面积按同样的顺序排列。'}
    controls={<><Tabs label="比较对象" options={['导数','积分后']} value={mode} set={select}/>
      <Slide label="积分上限 x" max={100} value={n} set={set} display={x.toFixed(2)}/></>} reset={()=>{select(0);set(65)}}
    legend={<><Key color={blue}>下界</Key><Key>实际值</Key><Key color={gold}>上界</Key></>}>
    <Axes x={b.left} y={b.Y(0)} xname="" yname=""/>
    {([[upper,gold],[middle,green],[lower,blue]] as const).map(([f,color],i)=>{
      return <g key={i}>
        {!mode&&<path d={region([b.at(0,0),...b.graph(f,0,x),b.at(x,0)])} fill={color} opacity=".15"/>}
        <Stroke pts={b.graph(f)} color={color}/>
        <Point xy={b.at(x,f(x))} color={color}/>
      </g>
    })}
    <Guideline pts={[b.at(x,0),b.at(x,upper(x))]}/>
    <text x={b.left} y="185">0</text><text x={b.right} y="185">1</text>
  </Diagram>
}

export function MirrorArea(){
  const [deg,set]=useState(60),s=angle(deg),b=box(-2.45,2.45,-.68,.42,21,314,26,169)
  const x0=pi/2
  return <Diagram title="导函数是奇函数，面积为什么要加倍" description="曲线关于纵轴对称，两个交点之间位于横轴下方。左右阴影大小相同。"
    caption={'截到两侧 '+deg+'°，总面积约为 $'+decimal(insideArea(s),4)+'$'}
    note={'$f(x)-f(-x)=0$，两端零点恰为 $\\pm\\pi/2$。中间函数值为负，面积要取积分的相反数。把左右端点推到零点，得到 $\\pi^2/2-4$。'}
    controls={<Slide label="对称截取角度" max={90} step={5} value={deg} set={set} display={deg+'°'}/>} reset={()=>set(60)}
    legend={<><Key>右半面积</Key><Key color={blue}>左半面积</Key></>}>
    <Axes x={b.X(0)} y={b.Y(0)} yname="" xname=""/>
    <Stroke pts={b.graph(evenBowl,-2.19,2.19)}/>
    {[-1,1].map(i=><g key={i}>
      <path d={region([b.at(0,0),...b.graph(evenBowl,0,s*i),b.at(s*i,0)])} fill={i>0?green:blue} opacity=".26"/>
      <Guideline pts={[b.at(s*i,0),b.at(s*i,evenBowl(s))]}/>
      <Point xy={b.at(x0*i,0)} color={gold}/>
      <text textAnchor="middle" x={b.X(x0*i)} y={b.Y(0)-16}>{i<0?'−π/2':'π/2'}</text>
    </g>)}
    <text className="outlined" x="168" y="188" textAnchor="middle">0</text>
  </Diagram>
}

export function PolarCut(){
  const [deg,set]=useState(45),a=angle(deg),s=offsetDisk(a)
  const p=site(148,166),R=131
  const outside=trace(128,t=>p(R,t*3*pi/4))
  const inside=trace(86,t=>p(R*Math.cos(t*pi/2),t*pi/2))
  return <Diagram title="扫过纵轴时，内半径变成零" description="在上半圆的大扇形内挖掉偏心半圆。射线扫过第一象限时内半径为角度的余弦，第二象限时从原点直接开始。"
    caption={'$'+decimal(s.inner,3)+'\\le r\\le 1$'}
    note={(deg<90?'小圆的极坐标方程为 $r=\\cos\\theta$，积分从小圆外沿开始。':'射线没有正半径的内圈交点，不能把负余弦当成下限。')+' 先积掉 $r$，当前角度给出的被积函数约为 $'+decimal(s.radial,4)+'$。'}
    controls={<Slide label="射线角度" max={135} value={deg} set={set} display={deg+'°'}/>} reset={()=>set(45)}
    legend={<><Key>保留区域</Key><Key color={blue}>挖去部分</Key><Key color={gold}>当前径向范围</Key></>}>
    <Axes x={148} y={166} yname="" bottom={181}/>
    <path d={region([...outside,[148,166],...inside.slice().reverse()])} fill={green} opacity=".21"/>
    <path d={region(inside)} fill={blue} opacity=".1"/>
    <Stroke pts={[...outside,[148,166]]}/>
    <Stroke pts={inside} color={blue}/>
    <Guideline pts={[[148,166],p(R*s.inner,a)]}/>
    <Stroke pts={[p(R*s.inner,a),p(R,a)]} color={gold} width={3}/>
    <Point xy={p(R*s.inner,a)} color={gold}/><Point xy={p(R,a)} color={gold}/>
    <text x="53" y="57" textAnchor="middle">135°</text>
    <text x="145" y="190" textAnchor="end">O</text><text x="279" y="190" textAnchor="middle">1</text>
  </Diagram>
}

export function MovingRing(){
  const [deg,set]=useState(145),t=angle(deg),v=washer(t)
  const b=box(pi/2,pi,1.3,pi,22,158,22,158),outer=(x:number)=>x,inner=(x:number)=>washer(x).r
  const R=61/pi
  return <Diagram title="同一条竖线，旋转后是一圈圆环" description="左图在直线和曲线之间截出面积。右图显示竖条绕横轴旋转后的圆环，内半径始终为正。"
    caption={'平面面积 $'+decimal(v.area,3)+'$，累计体积 $'+decimal(v.volume,3)+'$'}
    note={'平面面积就是 $f^{\\prime}(t)$。旋转后，外半径为 $t$，内半径为 $t+\\cos t$。截面要用两个圆的面积相减，当前约为 $'+decimal(v.section,3)+'$，不能把半径之差先平方。'}
    controls={<Slide label="右端点 t" min={90} max={180} value={deg} set={set} display={deg+'°'}/>} reset={()=>set(145)}
    legend={<><Key>内边界</Key><Key color={blue}>外边界</Key><Key color={gold}>本次截面</Key></>}>
    <path d={region([...b.graph(inner,pi/2,t),...b.graph(outer,t,pi/2)])} fill={green} opacity=".22"/>
    <Stroke pts={b.graph(outer)} color={blue}/><Stroke pts={b.graph(inner)}/>
    <Stroke pts={[b.at(t,inner(t)),b.at(t,t)]} color={gold} width={3}/>
    <Point xy={b.at(t,t)} color={gold}/><Point xy={b.at(t,v.r)} color={gold}/>
    <path d="M17 160H169M22 160V21" stroke={grid} strokeWidth="1.5"/>
    <text x="23" y="182" textAnchor="middle">π/2</text><text x="156" y="182">π</text>
    <circle cx="254" cy="96" r={t*R} stroke={blue} fill={gold} fillOpacity=".25" strokeWidth="2"/>
    <circle cx="254" cy="96" r={v.r*R} stroke={green} fill="var(--plot-bg)" strokeWidth="2"/>
    <Stroke pts={[[254,96],[254+v.r*R,96]]}/><Stroke pts={[[254,96],[254,96-t*R]]} color={blue}/>
    <Point xy={[254,96]} r={2.4}/><text x="254" y="182" textAnchor="middle">圆环截面</text>
  </Diagram>
}
