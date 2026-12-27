import {useState} from 'react'
import {Axes,blue,gold,green,grid,decimal} from './Frame'
import {box,Diagram,Guideline,Key,Net,Point,region,Slide,Stroke,Tabs,trace,type XY} from './Diagram'
import {arcXY,corner,cubeUpper,density,exactPair,fullVolume,horn,partialSeries,rectMass,reduceSlope,stripMass,triplet} from './models26'

export function Exact(){
  const [k,set]=useState(10)
  const u=k/10,b=box(.5,2.4,-2,3.3,32,283,24,170),p=exactPair(u)
  return <Diagram title="混合偏导相等，两条曲线差一个常数" description="画出解对应的 h 和 k。移动同一根竖线，交点的纵坐标之差始终是负一。"
    caption={'$h='+decimal(p.h,3)+'$，$k='+decimal(p.k,3)+'$'}
    note={'由交叉求导得到 $h^{\\prime}=k^{\\prime}$，故两条曲线只差一次竖直平移。回到 $u=1$，用初值确定 $k-h=-1$。图中代入最终解，可在任意正参数处复核。'}
    controls={<Slide label="乘积 u" min={5} max={24} value={k} set={set} display={u.toFixed(1)}/>} reset={()=>set(10)}
    legend={<><Key>h = f / u</Key><Key color={blue}>k = f″ / u</Key><Key color={gold}>差的绝对值</Key></>}>
    <Net area={b} x={[1,1.5,2]} y={[-2,-1,1,2,3]}/>
    <Axes x={b.left} y={b.Y(0)} yname="" xname="u" bottom={174}/>
    <Stroke pts={b.graph(x=>exactPair(x).h)}/><Stroke pts={b.graph(x=>exactPair(x).k)} color={blue}/>
    <Stroke pts={[b.at(u,p.h),b.at(u,p.k)]} width={3.5} color={gold}/>
    <Point xy={b.at(u,p.h)}/><Point xy={b.at(u,p.k)} color={blue}/>
    <text className="outlined" x={b.X(u)+10} y={b.Y(p.h-.5)+4} fill={gold}>1</text>
    {[.5,1,1.5,2].map(x=><text key={x} x={b.X(x)} y="190" textAnchor="middle">{x}</text>)}
  </Diagram>
}

export function GreenLoop(){
  const [n,set]=useState(140),a=n/100
  const b=box(-1,1,-.7,.7,54,282,21,180)
  const path=(t:number):XY=>t<=1?b.at(...arcXY(t)):b.at(1.5-t,1.5-t)
  const arc=trace(100,path),A=path(0),B=path(1)
  const moving=path(a),prev=path(Math.max(0,a-.015)),next=path(Math.min(2,a+.015))
  const turn=Math.atan2(next[1]-prev[1],next[0]-prev[0])*180/Math.PI
  return <Diagram title="沿原弧走，再沿直径返回" description="动箭头先沿椭圆下方和右侧逆时针从左下走到右上，再循直径向左下方闭合。阴影始终在行进方向的左侧。"
    caption={a<1?'沿 $L$ 从 A 到 B':a<2?'补线从 B 到 A，$t='+decimal(1.5-a)+'$':'回到 A，围成半个椭圆'}
    note={'闭路积分是 $6|D|=\\sqrt{3}\\pi$。补线的参数从 $1/2$ 减到 $-1/2$，留下的 $-3t^2$ 给出正的 $1/4$，所以原弧上还要减掉它。'}
    controls={<Slide label="沿正向边界行走" min={0} max={200} value={n} set={set} display={n<=100?'原弧 '+n+'%':'补线 '+(n-100)+'%'}/>} reset={()=>set(140)}
    legend={<><Key>原弧</Key><Key color={gold}>补线</Key></>}>
    <Axes x={168} y={b.Y(0)}/>
    <Stroke pts={trace(96,t=>b.at(...arcXY(1+t)))} dash color={grid}/>
    <path d={region(arc)} fill={green} opacity=".15"/>
    <Stroke pts={arc}/><Stroke pts={[B,A]} color={gold}/>
    <Point xy={A}/><Point xy={B}/><text x={A[0]-16} y={A[1]+12}>A</text><text x={B[0]+8} y={B[1]-10}>B</text>
    <path transform={'translate('+moving.join(' ')+') rotate('+turn+')'} d="M9 0L-7 -6L-4 0L-7 6Z" fill={a<=1?green:gold} stroke="var(--plot-bg)"/>
  </Diagram>
}

export function ThreeZeros(){
  const [stage,choose]=useState(1),derivative=stage===2
  const b=box(-1.12,1.12,derivative?-.16:-.063,derivative?.25:.063,31,298,27,175)
  const f=(x:number)=>derivative?triplet(x).first:triplet(x).F
  const d=1/Math.sqrt(3)
  return <Diagram title="三个零点，怎样得到二阶导数的零点" description="分三步看辅助函数的三个零点、两条水平切线，再看导函数在两零点中间的水平切线。"
    caption={['三个零点把区间一分为二','两侧各有一条水平切线','在两点之间再用一次罗尔定理'][stage]}
    note={'取 $f(x)=x+x^2/3-1/9$ 演示。它严格递增、总积分为零，却有 $f(0)\\ne0$。此时 $a=1/2$，$F=(x^3-x)/9$。'+(derivative?'图中改画 $F^{\\prime}$，水平切线给出 $F^{\\prime\\prime}(0)=0$。':'关键是让辅助函数在三点等高。')}
    controls={<Tabs label="罗尔定理的应用" options={['看 F','找驻点','看 F′']} value={stage} set={choose}/>} reset={()=>choose(1)}>
    <Axes x={b.X(0)} y={b.Y(0)} yname={derivative?'F′':'F'}/>
    <Stroke pts={b.graph(f,-1,1)}/>
    {!derivative&&[-1,0,1].map(x=><g key={x}><Point xy={b.at(x,0)} color={blue}/><text className="outlined" x={b.X(x)+(x===0?-15:7)} y={b.Y(0)+19}>{x}</text></g>)}
    {stage>0&&[-d,d].map((x,j)=><g key={j}>
      {!derivative&&<><Guideline pts={[b.at(x,0),b.at(x,f(x))]}/><Stroke pts={[b.at(x-.27,f(x)),b.at(x+.27,f(x))]} color={gold}/></>}
      <Point xy={b.at(x,f(x))} color={gold}/>
      <text x={b.X(x)+7} y={b.Y(f(x))+(j&&!derivative?18:-9)}>{j?'η₂':'η₁'}</text>
    </g>)}
    {derivative&&<><Stroke pts={[b.at(-.34,f(0)),b.at(.34,f(0))]} color={blue}/><Point xy={b.at(0,f(0))} color={blue}/><text x="185" y={b.Y(f(0))+17}>ξ</text></>}
  </Diagram>
}

export function CubicCap(){
  const [n,set]=useState(-8),x=n/10,r=cubeUpper(x),b=box(-1,1,0,2.2,39,296,24,154)
  const f=(u:number)=>1+u
  return <Diagram title="换元后，上限和积分方向一起变" description="连续函数示例，改变参数的正负，积分上限在零点两侧移动。向左时积分值为负。"
    caption={'$x^3='+decimal(r.u,3)+'$，$G(x^3)='+decimal(r.area,4)+'$'}
    note={'取 $g(u)=1+u$ 验算。'+(x<0?'积分向左，$G$ 为负，再除以负的 $x$。':x>0?'积分向右，直接按新上限计算。':'不能在零点除以 $x$，请改用差商。')+' 此时 $f(x)='+decimal(r.f,4)+'$，$f^{\\prime}(x)='+decimal(r.derivative,4)+'$。原证明只要求连续。'}
    controls={<Slide label="参数 x" value={n} set={set} min={-10} max={10} display={x.toFixed(1)}/>} reset={()=>set(-8)}
    legend={<><Key>g(u) = 1 + u</Key><Key color={gold}>积分方向</Key></>}>
    <Axes x={b.X(0)} y={b.Y(0)} xname="u" yname="" bottom={174}/>
    <path d={region([b.at(0,0),b.at(0,1),b.at(r.u,f(r.u)),b.at(r.u,0)])} fill={x<0?gold:green} opacity=".25"/>
    <Stroke pts={b.graph(f)}/>
    <Guideline pts={[b.at(r.u,f(r.u)),b.at(r.u,0)]} color={gold}/>
    <Point xy={b.at(r.u,f(r.u))} color={gold}/>
    {Math.abs(r.u)>.055&&<path d={'M'+b.X(0)+' 168H'+b.X(r.u)+'m'+(-6*Math.sign(x))+' -4l'+(6*Math.sign(x))+' 4 '+(-6*Math.sign(x))+' 4'} fill="none" stroke={gold} strokeWidth={2}/>}
    {[-1,0,1].map(v=><text x={b.X(v)} y="192" key={v} textAnchor="middle">{v}</text>)}
  </Diagram>
}

export function Spindle(){
  const [n,set]=useState(35),x=n/50,s=horn(x)
  const paint=(x:number,t:number):XY=>[35+73*x-15*horn(x).r*Math.cos(t),103-78*horn(x).r*Math.sin(t)]
  const ring=(x:number)=>trace(72,u=>paint(x,2*Math.PI*u))
  const profile=(a:number,b:number,sign:number)=>trace(140,v=>paint(a+v*(b-a),sign*Math.PI/2))
  return <Diagram title="拐点两侧，用不同的半径切圆盘" description="沿横轴移动圆截面。拐点左边是直线旋转成的锥体，右边按曲线收缩并向无穷远延伸。"
    caption={'$r='+decimal(s.r,3)+'$，截面积约为 $'+decimal(s.area,4)+'$'}
    note={(s.linear?'在圆锥内，半径为 $3\\sqrt{3}x/4$。':'过了拐点，半径为 $1/(1+x^2)$。')+' 到这里累积体积约占 '+decimal(100*s.v/fullVolume,1)+'%。图只画到 3.6，从当前截面到无穷远的体积还有 $'+decimal(s.left,4)+'$。'}
    controls={<Slide label="截面位置 x" value={n} set={set} min={0} max={180} display={x.toFixed(2)}/>} reset={()=>set(35)}
    legend={<><Key>线段 OM</Key><Key color={blue}>曲线边界</Key><Key color={gold}>圆盘</Key></>}>
    <Axes x={35} y={103} yname="" bottom={172}/>
    <path d={region([...profile(0,corner,1),...profile(corner,0,-1)])} fill={green} opacity=".12"/>
    <path d={region([...profile(corner,3.6,1),...profile(3.6,corner,-1)])} fill={blue} opacity=".14"/>
    {[1,-1].map(v=><g key={v}><Stroke pts={profile(0,corner,v)}/><Stroke pts={profile(corner,3.6,v)} color={blue}/></g>)}
    {[.25,corner,1,1.5,2,2.6,3.2].map(v=><Stroke key={v} pts={ring(v)} color={v===corner?green:grid} width={1.1}/>)}
    <Stroke pts={ring(x)} color={gold} fill={gold} opacity={.42}/>
    <Stroke pts={[[35+73*x,103],paint(x,Math.PI/2)]} color={gold}/>
    <Point xy={paint(corner,Math.PI/2)}/><text x="71" y="32">M</text>
    <text x="18" y="118">O</text><text x="307" y="121">…</text>
  </Diagram>
}

export function OrderDrop(){
  const [n,set]=useState(30),[mode,change]=useState(1),x=n/10,r=reduceSlope(x)
  const b=box(2,6,mode?-4.5:-26,1,36,295,25,173),f=(x:number)=>mode?reduceSlope(x).z:reduceSlope(x).p
  return <Diagram title="把一条弯曲的斜率图变成直线" description="转换前初始斜率是负九。取倒数再乘横坐标的平方，整个图像变成斜率负一的直线。"
    caption={'$p='+decimal(r.p,3)+'$，$x^2/p='+decimal(r.z,3)+'$'}
    note={'在 $x>2$ 上，$p=y^{\\prime}$ 始终为负。用初值点得到 $9/p(3)=-1$。新函数的导数恒为 $-1$，所以直线经过 $(3,-1)$，向左延伸到零点 2，但不能把它代回分母。'}
    controls={<><Tabs label="选择纵坐标" options={['斜率 p','变换后 x²/p']} value={mode} set={change}/>
      <Slide label="横坐标 x" value={n} min={22} max={60} set={set} display={x.toFixed(1)}/></>} reset={()=>{set(30);change(1)}}>
    <Axes x={b.left} y={b.Y(0)} yname="" bottom={174}/>
    <Stroke pts={b.graph(f,2.2,6)}/>
    {mode===1&&<><Guideline pts={[b.at(2,0),b.at(2.2,-.2)]}/><Point xy={b.at(2,0)} open/></>}
    <Guideline pts={[b.at(x,0),b.at(x,f(x)),b.at(2,f(x))]}/>
    <Point xy={b.at(3,f(3))} color={blue} r={6}/><Point xy={b.at(x,f(x))} color={gold}/>
    <text className="outlined" x={b.X(3)+10} y={b.Y(f(3))-10}>{mode?'(3, −1)':'(3, −9)'}</text>
    {[2,3,4,5,6].map(v=><text key={v} textAnchor="middle" x={b.X(v)} y="190">{v}</text>)}
  </Diagram>
}

export function PowerTail(){
  const [n,set]=useState(5),[v,pick]=useState(12),x=v/10,s=partialSeries(x,n)
  const b=box(-1.5,1.5,-.6,4,30,292,26,165)
  return <Diagram title="从第一项开始逼近，原点不会移动" description="比较精确曲线与幂级数部分和。两条曲线都经过原点，越靠近右端收敛边界，通常需要越多项。"
    caption={'$S_{'+n+'}('+decimal(x)+')\\approx '+decimal(s.sum,4)+'$'}
    note={'此处误差 $f-S_n\\approx '+decimal(s.error,5)+'$。积分常数抵掉了幂级数的常数项。把横坐标移到 0 验证，再试 1.5。两端 $\\pm2$ 的通项都不趋零。'}
    controls={<><Slide label="保留项数" value={n} min={1} max={28} set={set}/>
      <Slide label="比较位置 x" value={v} min={-15} max={15} set={pick} display={x.toFixed(1)}/></>} reset={()=>{set(5);pick(12)}}
    legend={<><Key>精确函数</Key><Key color={gold}>部分和</Key></>}>
    <Net area={b} x={[-1,1]} y={[1,2,3]}/>
    <Axes x={b.X(0)} y={b.Y(0)} yname="" bottom={174}/>
    <Stroke pts={b.graph(t=>partialSeries(t,n).target)}/>
    <Stroke pts={b.graph(t=>partialSeries(t,n).sum)} color={gold} dash/>
    <Guideline pts={[b.at(x,-.6),b.at(x,4)]}/>
    <Point xy={b.at(x,s.target)}/><Point xy={b.at(x,s.sum)} color={gold}/>
    {[-1.5,0,1.5].map(v=><text key={v} x={b.X(v)} y="190" textAnchor="middle">{v}</text>)}
  </Diagram>
}

export function VerticalStrip(){
  const [n,set]=useState(40),x=n/100
  const b=box(0,1,0,1,25,163,30,168),c=box(0,1,0,.4,199,309,30,168)
  const f=(y:number)=>density(x,y)
  return <Diagram title="固定横坐标，把一条竖线积成一个数" description="左图单位正方形颜色表示被积函数大小，右图是沿所选竖线由下而上取到的函数值，曲线下面积等于内积分。"
    caption={'此竖条上的内积分约为 $'+decimal(stripMass(x),4)+'$'}
    note={'先沿 $y$ 积分，原函数的负号让下限项成为正项。再从左侧累积到当前竖线，得到 $'+decimal(rectMass(x),4)+'$。把它推到最右边就能检查最终结果。'}
    controls={<Slide label="固定的位置 x" value={n} set={set} max={100} display={x.toFixed(2)}/>} reset={()=>set(40)}
    legend={<><Key>深浅表示函数值</Key><Key color={gold}>沿 y 的截面</Key></>}>
    <rect x="25" y="30" width="138" height="138" fill="none" stroke={grid}/>
    {Array.from({length:18*18},(_,i)=>{
      const a=i%18,b=Math.floor(i/18)
      return <rect key={i} x={25+138*a/18} y={168-138*(b+1)/18} width={7.8} height={7.8} fill={green} opacity={density((a+.5)/18,(b+.5)/18)*2.1}/>
    })}
    <Stroke pts={[b.at(x,0),b.at(x,1)]} color={gold} width={3}/>
    <Point xy={b.at(x,1)} color={gold}/>
    <text x="25" y="20">y</text><text x="167" y="179">x</text>
    <path d={region([...c.graph(f),c.at(1,0)])} fill={gold} opacity=".2"/>
    <Stroke pts={c.graph(f)} color={gold}/>
    <Axes x={c.left} y={c.bottom} yname="" xname="" left={190} right={319} bottom={177} top={23}/>
    <text x="251" y="21" textAnchor="middle">截面函数</text>
    <text x="317" y="186">y</text>
    {[0,1].map(j=><g key={j}>{[b,c].map(k=><text key={k.left} x={k.X(j)} textAnchor="middle" y="187">{j}</text>)}</g>)}
  </Diagram>
}
