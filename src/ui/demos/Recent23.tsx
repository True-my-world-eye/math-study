import {useState} from 'react'
import {Axes,blue,gold,green,grid,decimal} from './Frame'
import {box,Diagram,Guideline,Key,Point,region,Slide,Stroke,Tabs,trace,angle,site} from './Diagram'
import {around,bottom,congruent,contact,ellipseRadius,farStrip,heavyTail,nearZero,valley} from './models23'

function Tangent({triangle}:{triangle:boolean}){
  const start=triangle?150:165
  const [n,set]=useState(start),x=Math.exp(n/100),q=contact(x)
  const b=triangle?box(0,14.5,-2,9,26,303,20,166):box(0,9.2,-2.1,3.2,27,301,21,171)
  const f=(t:number)=>contact(t).y
  return <Diagram title={triangle?'切点移动时，两个截距怎样此消彼长':'切线的纵截距和积分的增减'}
    description={triangle?'轴截三角形的高等于切点横坐标，底是横截距。':'在曲线上移动切点，积分上限过零点后，新增部分落到横轴下方。'}
    caption={triangle?'横截距 $'+decimal(q.stop!,3)+'$，三角形面积 $'+decimal(q.triangle!,4)+'$':
      '$F(x)='+decimal(q.total,4)+'$，'+(n===200?'恰到最大值':n<200?'上限处为正，积分递增':'上限处为负，积分递减')}
    note={triangle?'切线为 $Y=(1-\\ln x)X+x$。横截距为 $x/(\\ln x-1)$。面积导数的符号看 $2\\ln x-3$，故 $\\ln x=1.5$ 时最小。':
      '由纵截距读出 $y-xy^\\prime=x$。初值给出 $y=x(2-\\ln x)$。积分函数的导数就是当前曲线高度，在 $x=e^2$ 处由正变负。'}
    legend={<><Key>曲线</Key><Key color={gold}>切线</Key></>}
    controls={<><Slide label="切点的 ln x" value={n} set={set} min={triangle?125:0} max={215} display={(n/100).toFixed(2)}/>
      <button className="text-link accent" onClick={()=>set(triangle?150:200)}>定位{triangle?'最小面积':'最大积分'}</button></>} reset={()=>set(start)}>
    <Axes x={b.left} y={b.Y(0)} top={10} bottom={179} xname="" yname=""/>
    {triangle?<path d={region([b.at(0,0),b.at(q.stop!,0),b.at(0,x)])} fill={blue} opacity=".2"/>:
      <path d={region([b.at(1,0),...b.graph(f,1,x),b.at(x,0)])} fill={blue} opacity=".23"/>}
    <Stroke pts={b.graph(f,triangle?Math.E:.03,8.85)}/>
    <Guideline pts={[b.at(x,q.y),b.at(x,0)]}/>
    {triangle?<><Stroke pts={[b.at(0,x),b.at(Math.max(q.stop!,x),Math.min(q.y,0))]} color={gold}/>
      <Point xy={b.at(q.stop!,0)} color={gold}/><Point xy={b.at(0,x)} color={gold}/></>:
      <Stroke pts={b.graph(a=>q.m*(a-x)+q.y,Math.max(0,x-.95),Math.min(x+1,8.85))} color={gold}/>}
    <Point xy={b.at(x,q.y)}/>
    <text x="29" y="195">0</text><text x="147" y="195" textAnchor="middle">x = {decimal(x,3)}</text>
  </Diagram>
}
export function SignedContact(){return <Tangent triangle={false}/>}
export function AxisTriangle(){return <Tangent triangle/>}

export function ImplicitPeak(){
  const [n,set]=useState(22),h=n/100
  const b=box(-.31,.31,-.14,.02,32,304,23,170),parabola=(x:number)=>-x*x
  const estimate=(nearZero(-h)+nearZero(h))/(h*h)
  return <Diagram title="水平切线只能说明一阶导数为零" description="原点附近的隐函数在两侧都低于水平切线，且与负平方函数贴近。"
    caption={'以 $h='+h.toFixed(2)+'$ 估得 $y^{\\prime\\prime}(0)\\approx '+decimal(estimate,4)+'$'}
    note={'代入初值确定 $a=1,b=-1$ 后，选过原点的局部分支。两侧越来越贴近 $-x^2$。正式判断用 $F_y=1$、$F_{xx}=2$ 得 $y^{\\prime\\prime}(0)=-2$。'}
    legend={<><Key>过原点的分支</Key><Key color={blue} dash>−x²</Key></>}
    controls={<Slide label="左右距离 h" min={1} max={30} value={n} set={set} display={h.toFixed(2)}/>} reset={()=>set(22)}>
    <Axes x={b.X(0)} y={b.Y(0)} yname=""/>
    <Guideline pts={b.graph(parabola)} color={blue}/>
    <Stroke pts={b.graph(nearZero)}/>
    {[-h,h].map(x=><g key={x}><Guideline pts={[b.at(x,0),b.at(x,nearZero(x))]}/><Point xy={b.at(x,nearZero(x))} color={gold}/></g>)}
    <Point xy={b.at(0,0)}/><text x="175" y="29">O</text>
  </Diagram>
}

export function Valley(){
  const [n,set]=useState(8),x=n/12,v=valley(x)
  const b=box(0,1,0,1,24,164,22,164),c=box(0,1,-.006,0,194,319,36,164)
  return <Diagram title="两条零线之间，谷底在哪里" description="左图是平方和立方两条曲线之间的距离，右图是固定横坐标后能达到的最低值。"
    caption={'中点高度为 $'+decimal(v.mid,4)+'$，对应 $f='+decimal(v.least,6)+'$'}
    note={'把两个因子的间距记为 $d=x^2-x^3$，固定 $x$ 后配方，谷底值为 $-d^2/4$。图示区间内，间距在 $x=2/3$ 最大。还需检查区间外的驻点及零线交点。'}
    legend={<><Key color={blue}>y = x²</Key><Key>y = x³</Key><Key color={gold}>中点与谷底</Key></>}
    controls={<Slide label="横坐标 x" value={n} set={set} max={12} display={n===8?'2/3':decimal(x,3)}/>} reset={()=>set(8)}>
    <path d="M24 21V164H166M194 164V36H319" fill="none" stroke={grid} strokeWidth="1.5"/>
    <Stroke pts={b.graph(t=>t*t)} color={blue}/><Stroke pts={b.graph(t=>t**3)}/>
    <Stroke pts={[b.at(x,v.p),b.at(x,v.q)]} color={gold} width={3}/>
    <Point xy={b.at(x,v.mid)} color={gold}/>
    <Stroke pts={c.graph(t=>valley(t).least)}/>
    <Guideline pts={[c.at(x,0),c.at(x,v.least)]}/><Point xy={c.at(x,v.least)} color={gold}/>
    {[b,c].map(p=><g key={p.left}><text y="184" x={p.left}>0</text><text y="184" x={p.right-3}>1</text></g>)}
    <text x="224" y="24">最低值</text>
  </Diagram>
}

export function CosSquare(){
  const [n,set]=useState(0),y=angle(n),v=bottom(y)
  const b=box(-4,1,-4,3,23,158,26,167),c=box(-Math.PI,Math.PI,-4,0,188,319,27,167)
  const f=(x:number)=>x*x/2-x*v.x
  return <Diagram title="先沿 x 配方，再沿 y 比较" description="左图的抛物线随角度滑动，右图追踪每一个顶点的高度，最低点在零度。"
    caption={'$x='+decimal(v.x,4)+'$ 时，截面最小值为 $'+decimal(v.minimum,4)+'$'}
    note={'每条截面抛物线在 $x=-e^{\\cos y}$ 达到最低。右图再比较 $-e^{2\\cos y}/2$。奇数倍 $\\pi$ 处沿两个方向增减相反，那些驻点是鞍点。'}
    controls={<Slide label="角度 y" min={-180} max={180} value={n} set={set} step={5} display={n+'°'}/>} reset={()=>set(0)}>
    <path d={'M23 '+b.Y(0)+'H158M'+b.X(0)+' 24V167M188 27H319M'+c.X(0)+' 27V167'} fill="none" stroke={grid} strokeWidth={1.5}/>
    <Stroke pts={b.graph(f,Math.max(-4,v.x-2.4),Math.min(1,v.x+2.4))} color={blue}/>
    <Stroke pts={c.graph(t=>bottom(t).minimum)}/>
    <Point xy={b.at(v.x,v.minimum)} color={gold}/><Point xy={c.at(y,v.minimum)} color={gold}/>
    <text x="47" y="188">固定角度</text>
    <text x="184" y="188">−π</text><text x="250" y="188">0</text><text x="312" y="188">π</text>
  </Diagram>
}

export function FarStrip(){
  const [n,set]=useState(30),[i,choose]=useState(0),x=n/10,p=farStrip(x)
  const b=box(1,8,0,i?1.7:.8,29,302,19,164)
  const f=(t:number)=>i?Math.PI*farStrip(t).r**2:farStrip(t).r
  return <Diagram title="同一无界区域，面积与体积谁收敛得快"
    description="曲线下的阴影是截到给定上限时的累计量，切换后用圆截面积代替高度。"
    caption={(i?'体积':'面积')+'为 $'+decimal(i?p.volume:p.area,5)+'$，尾项约为 $'+decimal(i?p.leftVolume:p.leftArea,5)+'$'}
    note={i?'旋转后要积 $\\pi y^2$，与 $\\pi/x^4$ 同阶，尾项为三次倒数的量级。全体积为 $\\pi(1-\\pi/4)$。':
      '从 1 向右累积高度。远处 $y$ 与 $1/x^2$ 同阶，尾项为一次倒数的量级。整个区域的面积为 $\\ln(1+\\sqrt2)$。'}
    controls={<><Tabs label="累积方式" options={['高度','圆截面积']} value={i} set={choose}/>
      <Slide label="截断上限" min={10} max={80} value={n} set={set} display={x.toFixed(1)}/></>} reset={()=>{set(30);choose(0)}}>
    <Axes x={29} y={164} yname="" bottom={172}/>
    <path d={region([b.at(1,0),...b.graph(f,1,x),b.at(x,0)])} fill={green} opacity=".25"/>
    <Stroke pts={b.graph(f)}/>
    <Stroke pts={[b.at(x,0),b.at(x,f(x))]} color={gold} width={3}/>
    <Point xy={b.at(x,f(x))} color={gold}/>
    <text x="26" y="187">1</text><text x="298" y="187">8</text>
    <text x="184" y="39">{i?'πy²':'y'}</text>
  </Diagram>
}

export function MiddlePoint(){
  const [k,choose]=useState(0),[n,set]=useState(5)
  const c=n/10,v=around(c),b=box(-1,1,-2.1,3,32,302,22,167)
  const center=k?c:0,y=v.f(center),line=(x:number)=>y+(2*center-2*c)*(x-center)
  return <Diagram title="在中点展开，还是在极值点展开" description="固定左右端点。选择展开中心后，虚线为切线，与函数值的差是泰勒余项。"
    caption={k?'$|f^{\\prime\\prime}|=2\\ge '+decimal(v.requirement)+'$':'端点值相加为 $'+decimal(v.sum)+'$，等于二阶导数'}
    note={'取 $a=1$、$f=x^2-2cx$ 作例子。'+(k?'在极值点展开，切线水平，余项由两端到它的距离决定。一般证明取两个余项中二阶导数绝对值较大的一个。':
      '在原点展开，两端的一阶项相消。一般证明还要用二阶导数的连续性，才能从两个余项的平均值找到同一个点。')}
    controls={<><Tabs label="展开中心" options={['原点','极值点']} value={k} set={choose}/>
      <Slide label="极值点 c" min={-9} max={9} value={n} set={set} display={c.toFixed(1)}/></>} reset={()=>{set(5);choose(0)}}
    legend={<><Key color={blue} dash>切线</Key><Key color={gold}>余项</Key></>}>
    <Axes x={b.X(0)} y={b.Y(0)} yname="" xname="" bottom={175}/>
    <Stroke pts={b.graph(v.f)}/>
    <Guideline pts={b.graph(line)} color={blue}/>
    {[-1,1].map(x=><g key={x}>
      <Stroke pts={[b.at(x,line(x)),b.at(x,v.f(x))]} color={gold}/><Point xy={b.at(x,v.f(x))}/>
      <text x={b.X(x)} y="196" textAnchor="middle">{x}</text>
    </g>)}
    <Point xy={b.at(center,y)} color={blue}/>
  </Diagram>
}

export function EllipseRatio(){
  const [deg,set]=useState(39),a=angle(deg),v=ellipseRadius(a),p=site(59,172)
  const arc=(outside:boolean)=>trace(80,t=>{const q=ellipseRadius(t*Math.PI/3);return p((outside?q.outer:q.inner)*82,t*Math.PI/3)})
  const inner=arc(false),outer=arc(true)
  return <Diagram title="旋转射线，两条半径的比值不变" description="极角从零转到六十度，射线截得的内外半径都变化，但比值始终是根号二。"
    caption={'内半径 $'+decimal(v.inner,4)+'$，外半径 $'+decimal(v.outer,4)+'$'}
    note={'同一极角下，两个椭圆方程的左侧只有半径平方不同。因此径向积分 $\\int dr/r=\\ln\\sqrt2$。再除以 $3\\cos^2\\theta+\\sin^2\\theta$，当前为 $'+decimal(v.kernel,5)+'$。'}
    controls={<Slide label="极角" max={60} value={deg} set={set} display={deg+'°'}/>} reset={()=>set(39)}>
    <Axes x={59} y={172} bottom={186} left={36}/>
    <path d={region([...outer,...inner.slice().reverse()])} stroke={green} strokeWidth={2} fill={green} fillOpacity=".2"/>
    <Guideline pts={[[59,172],outer.at(-1)!]}/>
    <Stroke pts={[[59,172],p(v.inner*82,a)]} color={blue}/>
    <Stroke pts={[p(v.inner*82,a),p(v.outer*82,a)]} color={gold} width={3}/>
    {[v.inner,v.outer].map(r=><Point xy={p(r*82,a)} key={r} color={gold}/>)}
    <text x="103" y="40">60°</text><text x="45" y="190">O</text><text x="234" y="127">外 / 内 = √2</text>
  </Diagram>
}

export function Congruent(){
  const [a,set]=useState(2),[b,pick]=useState(-1)
  const u=a/2,v=b/2,w=congruent(u,v)
  return <Diagram title="二次型的值相等，向量长度未必相等" description="上两行比较变换前后的二次型，下两行比较两向量的长度平方。"
    caption={'$y=(1,'+decimal(u)+','+decimal(v)+')^T$，第一分量变为 $'+decimal(w.x)+'$'}
    note={'取 $x_1=y_1-y_2+y_3$，其余分量不变。这组可逆变换让两式恒等。下方长度不相等只能排除这一个变换。要排除所有正交变换，比较两个矩阵的迹 5 与 3。'}
    controls={<><Slide label="第二分量" value={a} set={set} min={-3} max={3} display={u.toFixed(1)}/>
      <Slide label="第三分量" value={b} set={pick} min={-3} max={3} display={v.toFixed(1)}/></>} reset={()=>{set(2);pick(-1)}}>
    {[w.f,w.g,w.xLen,w.yLen].map((z,i)=><g key={i} transform={'translate(0 '+(28+43*i)+')'}>
      <text x="5" y="6">{['f(x)','g(y)','‖x‖²','‖y‖²'][i]}</text>
      <rect x="48" y="-8" width="219" height="17" rx="4" fill={grid}/>
      <rect x="48" y="-8" width={219*z/(i<2?10:21)} height="17" rx="4" fill={i<2?green:i===2?gold:blue}/>
      <text x="323" y="6" textAnchor="end">{decimal(z)}</text>
    </g>)}
    <path d="M8 92H323" stroke={grid}/>
  </Diagram>
}

export function HeavyTail(){
  const [n,set]=useState(35),m=n/10,p=heavyTail(m)
  const b=box(0,8,0,1.1,27,301,20,159)
  const mass=(x:number)=>Math.exp(-x),moment=(x:number)=>1-Math.exp(-x)
  return <Diagram title="概率在收敛，截断的一阶矩还在增长" description="以 ln(1+y) 为横坐标。蓝色表示概率，绿色表示一阶矩，绿色面积将持续增长。"
    caption={'$P(Y\\le R)\\approx '+decimal(p.mass,4)+'$，截到 $R$ 的一阶矩为 $'+decimal(p.moment,4)+'$'}
    note={'令 $t=\\ln(1+y)$。概率微元变成 $e^{-t}dt$，加权后却是 $(1-e^{-t})dt$。后者的高度趋于 1，因此 $EY$ 不存在有限值。'}
    legend={<><Key color={blue}>概率</Key><Key>一阶矩</Key></>}
    controls={<Slide label="截断点 R" value={n} set={set} max={80} display={decimal(p.limit,2)}/>} reset={()=>set(35)}>
    <Axes x={27} y={159} yname="" xname="t" bottom={167}/>
    {([mass,moment] as const).map((f,i)=><g key={i}>
      <path d={region([b.at(0,0),...b.graph(f,0,m),b.at(m,0)])} fill={i?green:blue} opacity=".21"/>
      <Stroke pts={b.graph(f)} color={i?green:blue}/>
    </g>)}
    <Guideline pts={[b.at(m,0),b.at(m,1.08)]} color={gold}/>
    <text x="23" y="186">0</text><text x="121" y="186">t = ln(1+y)</text><text x="297" y="186">8</text>
  </Diagram>
}
