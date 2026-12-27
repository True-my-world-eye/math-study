import {useState} from 'react'
import {Axes,blue,gold,green,grid,decimal} from './Frame'
import {box,Diagram,Guideline,Key,Net,Point,region,Slide,Stroke,Tabs,trace,Cut,angle,site} from './Diagram'
import {action,angular,branch,disk,jumpA,leaf,nearest,normal,rational,remainders,splitSeries,surface,valleySide} from './models21'

export function Remainders(){
  const [n,set]=useState(24),[side,pick]=useState(1),x=(side?1:-1)*n/100,p=remainders(x)
  const b=box(-.6,.6,-.85,1.62)
  return <Diagram title="把无穷大之差拆成两个有限量" description="分成积分项与倒数差。靠近零，两项各自有极限，叠加后趋于二分之一。"
    caption={'$'+decimal(p.a,5)+'+('+decimal(p.b,5)+')='+decimal(p.sum,5)+'$'}
    note={'第一项是积分除以 $e^x-1$，趋于 1。余下的两个倒数先通分，$\\sin x-(e^x-1)$ 的首项为 $-x^2/2$，所以倒数差趋于 $-1/2$。'}
    controls={<><Tabs label="趋近方向" value={side} set={pick} options={['从左','从右']}/>
      <Slide label="到零点的距离" min={1} max={60} value={n} set={set} display={(n/100).toFixed(2)}/></>} reset={()=>{set(24);pick(1)}}
    legend={<><Key color={blue}>积分项</Key><Key color={gold}>倒数差</Key><Key>原式</Key></>}>
    <Axes x={b.X(0)} y={b.Y(0)} xname="" yname=""/>
    <Guideline pts={[b.at(x,-.85),b.at(x,1.62)]}/>
    {(['a','b','sum'] as const).map((k,i)=>{
      const color=[blue,gold,green][i]
      return <g key={k}>
        <Stroke pts={b.graph(t=>remainders(t)[k])} color={color}/>
        <Point xy={b.at(0,remainders(0)[k])} color={color} open/>
        <Point xy={b.at(x,p[k])} color={color}/>
      </g>
    })}
  </Diagram>
}

export function Jumps(){
  const [n,set]=useState(36),a=n/100*jumpA,l=branch(a,0,-1),r=branch(a,0,1),b=box(-1,1,0,3,31,301,19,168)
  return <Diagram title="两个跳跃何时相互抵消" description="分别绘出零点左边和右边的函数，并用空心点标注左右极限。"
    caption={'左极限 $'+decimal(l,4)+'$，右极限 $'+decimal(r,4)+'$'}
    note={'记 $a_*=(e^{-1}-e)/\\pi$。从左到右，幂指项的极限由 $e^{-1}$ 变成 $e$，反正切项改变 $a\\pi$。把两点调到同高，函数在零点仍未定义。'}
    controls={<><Slide label="系数 a 相对 a* 的比例" min={0} max={140} value={n} set={set} display={n+'%'}/>
      <button className="text-link accent" onClick={()=>set(100)}>让跳跃抵消</button></>} reset={()=>set(36)}>
    <Axes x={b.X(0)} y={b.Y(0)} yname=""/>
    {[-1,1].map((s,j)=><g key={s}>
      <Stroke pts={b.graph(x=>branch(a,x,s),Math.min(s,0),Math.max(s,0))} color={j?green:blue}/>
      <Point xy={b.at(0,j?r:l)} open color={j?green:blue}/>
    </g>)}
    <Guideline pts={[b.at(0,l),b.at(0,r)]} color={gold}/>
    <text x="53" y="31" fill={blue}>左侧</text><text x="260" y="31" fill={green}>右侧</text>
  </Diagram>
}

function SeriesDemo({both}:{both:boolean}){
  const [k,locate]=useState(both?6:-10),[n,set]=useState(6),x=k/10
  const b=box(1,36,0,both?3.45:1.1,31,307,26,161),p=splitSeries(x,n)
  const exact=p.exact+(both?1/Math.expm1(x):0)
  return <Diagram title={both?'把两列的部分和分别画出来':'两端都收敛，靠近哪一端更慢'}
    description="横坐标为截取的项数。绿色部分和逐渐靠近虚线标记的和，切换横坐标观察速度。"
    caption={'已加到第 '+n+' 项，部分和 $'+decimal(p.power+(both?p.geometric:0),4)+'$，目标 $'+decimal(exact,4)+'$'}
    note={both?'示意区间取 $0.3\\le x\\le1$。正半轴上，第一列是几何级数，第二列在 $x=1$ 用望远镜求和。若 $x\\le0$，只看奇数 $n$，此时 $x^{n+1}\\ge0$ 且 $e^{-nx}\\ge1$，所以通项不趋于零。':
      '由初值可知每项为 $x^{n+1}/[n(n+1)]$。两端都绝对收敛。取 $x=1$ 时余项恰为 $1/(n+1)$，取 $-1$ 时正负交错，和为 $2\\ln 2-1$。'}
    controls={<><Slide label="自变量 x" min={both?3:-10} max={10} value={k} set={locate} display={x.toFixed(1)}/>
      <Slide label="截取项数 n" min={1} max={36} value={n} set={set}/></>} reset={()=>{locate(both?6:-10);set(6)}}
    legend={<><Key>部分和</Key>{both&&<Key color={blue}>其中的指数项</Key>}<Key color={gold} dash>和函数</Key></>}>
    <Axes x={b.left} y={161} xname="n" yname="" bottom={170}/>
    <Guideline pts={[b.at(1,exact),b.at(36,exact)]} color={gold}/>
    {Array.from({length:36},(_,i)=>{
      const t=splitSeries(x,i+1),g=both?t.geometric:0
      return <g key={i} opacity={i<n?1:.25}>
        {both&&<Point xy={b.at(i+1,g)} color={blue} r={2.9}/>}
        <Point xy={b.at(i+1,t.power+g)} r={i===n-1?5:2.9}/>
      </g>
    })}
    {[1,10,20,30,36].map(a=><text x={b.X(a)} textAnchor="middle" y="185" key={a}>{a}</text>)}
  </Diagram>
}
export function TwoSeries(){return <SeriesDemo both/>}
export function PowerSteps(){return <SeriesDemo both={false}/>}

export function SplitRational(){
  const [i,choose]=useState(1),[n,set]=useState(40)
  const segments=[[-4,-1.05],[-.95,0],[0,4]],left=segments[i][0]
  const x=left+(segments[i][1]-left)*n/100,v=rational(x)
  const b=box(-4,4,-5,7,25,310,19,172)
  return <Diagram title="分母零点与绝对值换号点作用不同" description="曲线在负一处断开，在零点连续通过。选一段观察二阶导数符号和渐近线。"
    caption={v.second===null?'在零点二阶导数不存在':'$x='+decimal(x,3)+'$，$f^{\\prime\\prime}(x)='+decimal(v.second,3)+'$'}
    note={'$-1$ 处有竖直渐近线，零点仅需分段。负半轴的二阶导为 $-2/(1+x)^3$，正半轴为 $2/(1+x)^3$。去无穷远时分别与两条斜线比较。'}
    controls={<><Tabs label="观察区间" value={i} set={choose} options={['x < −1','−1 到 0','x ≥ 0']}/>
      <Slide label="区间内位置" max={100} value={n} set={set} display={decimal(x,3)}/></>} reset={()=>{set(40);choose(1)}}>
    <Axes x={b.X(0)} y={b.Y(0)} yname=""/>
    <Guideline pts={[b.at(-1,-5),b.at(-1,7)]} color={gold}/>
    <Guideline pts={[b.at(-4,5),b.at(0,1)]} color={blue}/><Guideline pts={[b.at(0,-1),b.at(4,3)]} color={blue}/>
    <Cut x={25} y={19} w={285} h={153}>
      {segments.map(([l,r],j)=><Stroke key={j} pts={b.graph(t=>rational(t).value,l,r,160)} color={j===i?green:'var(--muted)'} width={i===j?3:1.6}/>)}
    </Cut>
    <Point xy={b.at(x,Math.max(-5,Math.min(7,v.value)))} color={gold} open={v.value< -5||v.value>7}/>
    <text x={b.X(-1)} y="190" textAnchor="middle">−1</text><text x={b.X(0)+6} y="190">0</text>
    {(v.value< -5||v.value>7)&&<text x="187" y="26">点在图外</text>}
  </Diagram>
}

export function SplitValley(){
  const [n,set]=useState(0),y=n/10
  const b=box(-3,3,-1.2,5,26,306,20,166)
  const f=(x:number)=>valleySide(x,y)
  return <Diagram title="沿 y 抬高截面，比较左右两支" description="固定 y 后分别看负半轴和正半轴。虚线为 y 等于零的参照曲线，两个极小点都在这条线上。"
    caption={'$x=-1$ 时为 $'+decimal(f(-1),4)+'$，$x=1/2$ 时为 $'+decimal(f(.5),4)+'$'}
    note={'增加量是 $y^2/(2x^2)$，只在 $y=0$ 消失。先让 $y=0$，考察剩下的一元函数。它在两段各有一个极小点，零点不在定义域内。'}
    controls={<Slide label="截面 y" min={-12} max={12} value={n} set={set} display={y.toFixed(1)}/>} reset={()=>set(0)}>
    <Axes x={b.X(0)} y={b.Y(0)} yname=""/>
    <Cut x={26} y={20} w={280} h={146}>
      {[[-3,-.18],[.12,3]].map(([a,c],j)=><g key={j}>
        <Guideline pts={b.graph(t=>valleySide(t,0),a,c)} color={blue}/>
        <Stroke pts={b.graph(f,a,c,160)}/>
      </g>)}
      {[-1,.5].map(x=><g key={x}><Guideline pts={[b.at(x,f(x)),b.at(x,0)]}/><Point xy={b.at(x,f(x))} color={gold}/></g>)}
    </Cut>
    <text x={b.X(-1)} y="188" textAnchor="middle">−1</text><text x={b.X(.5)} y="188" textAnchor="middle">1/2</text>
  </Diagram>
}

export function CircleDistance(){
  const [n,set]=useState(141),v=nearest(angle(n))
  const R=9/Math.SQRT2,b=box(-R,R,-R,R,36,198,20,182),p=b.at(v.X,v.Y)
  const k=(39-v.z)/18,q=b.at(4*k,Math.SQRT2*k)
  return <Diagram title="让圆上的半径指向线性函数的反方向"
    description="圆是配方和伸缩后的投影，蓝线为方向向量，右边读数是空间点离水平面的距离。"
    caption={'原坐标 $('+[v.x,v.y,v.z].map(t=>decimal(t,3)).join(',')+')$'}
    note={'代入 $X=x+2,\\ Y=\\sqrt2(y+1/2)$，有 $z=39-4X-\\sqrt2Y$。它始终为正。选与 $(4,\\sqrt2)$ 反向的半径，使内积最小，得到最大距离 66。'}
    controls={<><Slide label="与蓝色方向的夹角" max={180} value={n} set={set} display={n+'°'}/>
      <button className="text-link accent" onClick={()=>set(180)}>取反向半径</button></>} reset={()=>set(141)}>
    <circle cx="117" cy="101" r="81" stroke={grid} fill="none" strokeWidth="2"/>
    <Guideline pts={[b.at(-R,0),b.at(R,0)]}/><Guideline pts={[b.at(0,-R),b.at(0,R)]}/>
    <Stroke pts={[b.at(0,0),b.at(6,3/Math.SQRT2)]} color={blue}/>
    <Stroke pts={[b.at(0,0),p]}/><Guideline pts={[p,q]} color={gold}/><Point xy={q} color={gold} r={3}/><Point xy={p}/>
    <rect x="247" y="23" height="152" width="23" rx="4" fill={grid}/>
    <rect x="247" y={175-v.z*152/66} height={v.z*152/66} width="23" rx="4" fill={green}/>
    <text x="278" y="31">66</text><text x="278" y="151">12</text>
    <text x="259" y="194" textAnchor="middle">距离 {decimal(v.z)}</text>
  </Diagram>
}

export function RevolveArc(){
  const [n,set]=useState(70),x=4+n/20,s=surface(x)
  const b=box(4,9,-6,6,34,275,21,179)
  const r=(t:number)=>surface(t).radius
  return <Diagram title="用圆周长乘弧长，累积侧面积" description="围绕横轴旋转得到敞口曲面，金色环所在位置给出半径。计算的是曲面侧面积，不含两端盖。"
    caption={'已走弧长 $'+decimal(s.length,4)+'$，已扫侧面积约 $'+decimal(s.area,4)+'$'}
    note={'半径为 $\\sqrt x(x-3)/3$，弧长微元为 $(x+1)dx/(2\\sqrt x)$。带状曲面沿斜面展开，故要乘弧长微元。移到 9 得到 $425\\pi/9$。'}
    controls={<Slide label="圆环位置" max={100} value={n} set={set} display={x.toFixed(2)}/>} reset={()=>set(70)}>
    <Axes x={b.left} y={b.Y(0)} yname="" bottom={148} top={48}/>
    <path d={region([...b.graph(r,4,x),...b.graph(t=>-r(t),x,4)])} fill={green} opacity=".2"/>
    {[4,5,6,7,8,9].map(v=><ellipse key={v} cx={b.X(v)} cy="100" rx={r(v)*2.7} ry={r(v)*79/6} fill="none" stroke={grid}/>)}
    <Stroke pts={b.graph(r)}/><Stroke pts={b.graph(t=>-r(t))}/>
    <ellipse cx={b.X(x)} cy="100" rx={s.radius*2.7} ry={s.radius*79/6} fill={gold} fillOpacity=".14" stroke={gold} strokeWidth="2"/>
    <Stroke pts={[b.at(x,0),b.at(x,r(x))]} color={gold}/><Point xy={b.at(x,r(x))} color={gold}/>
    <text x="32" y="178">4</text><text x="300" y="181">9</text>
  </Diagram>
}

export function AngularIntegral(){
  const [n,set]=useState(72),[k,pick]=useState(33),r=n/100,a=angle(k),v=angular(r,a)
  const p=site(45,166),R=185,arc=(s:number,d:number)=>trace(90,t=>p(s*R,t*d))
  return <Diagram title="先沿固定半径的圆弧积分"
    description="先选半径，再沿圆弧改变角度。橙色标出已走弧段，绿扇形表示该半径以内的区域。"
    caption={'当前角向累积值 $'+decimal(v.inside,5)+'$，该半径内 45° 的总积分 $'+decimal(v.area,5)+'$'}
    note={'写成极坐标后有因子 $r^3\\cos 2\\theta$。对 $\\theta$ 积分，指数的导数提供 $2r^2\\cos 2\\theta$。先把角度推到 45°，再把半径推到 1。'}
    controls={<><Slide label="半径 r" min={1} max={100} value={n} set={set} display={r.toFixed(2)}/>
      <Slide label="走过的角度" max={45} value={k} set={pick} display={k+'°'}/></>} reset={()=>{set(72);pick(33)}}>
    <Axes x={45} y={166} bottom={177} left={22}/>
    <path d={region([[45,166],...arc(r,Math.PI/4)])} fill={green} opacity=".21"/>
    <Stroke pts={[[45,166],...arc(1,Math.PI/4).reverse()]} color={blue}/>
    <Guideline pts={[[45,166],p(R,a)]}/>
    <Stroke pts={arc(r,a)} color={gold} width={4}/>
    <Point xy={p(R*r,a)} color={gold}/><text x="177" y="25">45°</text><text x="225" y="187">1</text>
  </Diagram>
}

export function PositiveDisk(){
  const [n,set]=useState(16),r=n/10,v=disk(r),b=box(0,3,-5.5,5,191,314,30,162)
  const f=(x:number)=>disk(x).height
  return <Diagram title="正贡献全部留下，负贡献全部舍去"
    description="左图增加圆盘半径，过了虚线后多出的环带会扣去积分值。右图给出被积函数在圆边上的符号。"
    caption={'半径为 $'+r.toFixed(1)+'$，积分为 $'+decimal(v.value/Math.PI,4)+'\\pi$'}
    note={'圆内高度为正，圆外高度为负，零界线恰好围成允许的区域。仅比较圆盘还不足以证明全局最优，要用符号说明任何改动都不可能提高积分。'}
    controls={<Slide label="圆盘半径" max={30} value={n} set={set} display={r.toFixed(1)}/>} reset={()=>set(16)}
    legend={<><Key>正贡献</Key><Key color={gold}>负贡献</Key></>}>
    <circle cx="85" cy="99" r={Math.min(r,2)*24} fill={green} fillOpacity=".36"/>
    {r>2&&<circle cx="85" cy="99" r={(r+2)*12} stroke={gold} strokeWidth={(r-2)*24} fill="none" opacity=".45"/>}
    <circle cx="85" cy="99" r="48" fill="none" stroke={green} strokeDasharray="4 3"/>
    <circle cx="85" cy="99" r={r*24} fill="none" stroke={r>2?gold:blue} strokeWidth="2"/>
    <Stroke pts={[[85,99],[85+24*r,99]]} color={r>2?gold:blue}/>
    <Axes x={191} y={b.Y(0)} left={179} right={322} yname="" xname="r" bottom={169}/>
    <Stroke pts={b.graph(f,0,2)}/><Stroke pts={b.graph(f,2,3)} color={gold}/>
    <Guideline pts={[b.at(r,0),b.at(r,v.height)]}/><Point xy={b.at(r,v.height)} color={r>2?gold:green}/>
    <text x="235" y="19">4 − r²</text><text x={b.X(2)-8} y={b.Y(0)+18}>2</text>
  </Diagram>
}

export function NormalLine(){
  const [n,set]=useState(116),x=n/100,v=normal(x),b=box(0,1.55,0,5.3,38,301,20,167)
  return <Diagram title="移动法线，让它在纵轴上的截距最低" description="橙色线为法线，蓝色点是截距。改变切点横坐标，比较法线的纵截距。"
    caption={'$P=('+decimal(x)+','+decimal(v.y,4)+')$，截距 $'+decimal(v.intercept,4)+'$'}
    note={'曲线为 $y=1+x^6/3$，法线斜率是 $-1/(2x^5)$。截距由两项相反的变化共同决定。对截距求导，符号与 $x^{10}-1$ 相同。'}
    controls={<Slide label="切点横坐标" min={70} max={150} value={n} set={set} display={x.toFixed(2)}/>} reset={()=>set(116)}>
    <Axes x={38} y={167} bottom={176}/>
    <Stroke pts={b.graph(t=>normal(t).y,.01,1.52)}/>
    <Guideline pts={[b.at(0,11/6),b.at(1.4,11/6)]} color={blue}/>
    <Stroke pts={[b.at(0,v.intercept),b.at(x+.05,v.y+v.m*.05)]} color={gold}/>
    <Point xy={b.at(0,v.intercept)} color={blue}/><Point xy={b.at(x,v.y)} color={gold}/>
    <Guideline pts={[b.at(x,0),b.at(x,v.y)]}/>
    <text x={b.X(x)} y="188" textAnchor="middle">{x.toFixed(2)}</text>
    <text x="49" y={b.Y(11/6)-8} className="outlined">最低 11/6</text>
  </Diagram>
}

export function RootDirections(){
  const [n,set]=useState(24),[k,choose]=useState(1),t=angle(n)
  const a=Math.cos(t),d=Math.sin(t),b=box(0,1.25,0,4.4,36,291,20,164)
  return <Diagram title="把向量拆到两个正交子空间" description="水平分量沿特征向量，纵向表示它的正交补中的一个单位方向。每乘一次 C，纵向分量加倍。"
    caption={'经过 '+k+' 次变换，分量为 $('+decimal(a,3)+','+decimal(action(a,d,k).t,3)+')$'}
    note={'以 $v=(1,1,-1)^T$ 为第一方向。目标矩阵在该方向特征值为 1，在垂直子空间为 4。正定平方根只能选 1 和 2。图中两轴采用不同刻度。'}
    controls={<><Tabs label="作用次数" value={k} set={choose} options={['原向量','乘 C','乘 C²']}/>
      <Slide label="原向量与 v 的夹角" max={90} value={n} set={set} display={n+'°'}/></>} reset={()=>{set(24);choose(1)}}
    legend={<><Key color={blue}>初始</Key><Key>当前</Key></>}>
    <Net area={b} x={[.5,1]} y={[1,2,3,4]}/><Axes x={36} y={164} xname="v" yname="" bottom={173}/>
    {Array.from({length:k+1},(_,j)=>{
      const w=action(a,d,j),color=j===k?green:blue
      return <g key={j}><Stroke pts={[b.at(0,0),b.at(w.s,w.t)]} color={color} dash={j!==k}/><Point xy={b.at(w.s,w.t)} color={color}/></g>
    })}
    {[1,2,4].map(v=><text key={v} x="16" y={b.Y(v)+4}>{v}</text>)}
    <text x={b.X(1)} y="187" textAnchor="middle">1</text>
  </Diagram>
}

export function Lemniscate(){
  const [n,set]=useState(27),a=angle(n),v=leaf(a),p=site(41,159),R=230
  const edge=(a:number)=>trace(180,t=>p(R*leaf(a*t).r,a*t))
  return <Diagram title="半径平方必须非负，角度到哪里为止" description="从横轴扫到四十五度时，可取的半径缩到零。阴影为当前已经扫过的区域。"
    caption={'$r_{\\max}='+decimal(v.r,4)+'$，已扫区域的积分为 $'+decimal(v.value,6)+'$'}
    note={'除原点外，边界为 $r^2=\\cos2\\theta$。径向积分后留下 $\\sin2\\theta\\cos^22\\theta/8$。射线转到 45° 时恰好回到原点，累计得到 $1/48$。'}
    controls={<Slide label="射线角度" max={45} value={n} set={set} display={n+'°'}/>} reset={()=>set(27)}>
    <Axes x={41} y={159} bottom={176}/>
    <path d={region([[41,159],...edge(a)])} fill={green} opacity=".24"/>
    <Guideline pts={[[41,159],p(188,Math.PI/4)]} color={blue}/>
    <Stroke pts={edge(Math.PI/4)}/>
    <Stroke pts={[[41,159],p(v.r*R,a)]} color={gold} width={3}/>
    <Point xy={p(v.r*R,a)} color={gold}/>
    <text x="179" y="30">45°</text><text x="267" y="182">1</text><text x="27" y="182">O</text>
  </Diagram>
}
