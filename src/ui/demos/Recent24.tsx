import {useState} from 'react'
import {Axes,blue,gold,green,grid,decimal} from './Frame'
import {box,Diagram,Guideline,Key,Net,Point,region,Slide,Stroke,Tabs,trace} from './Diagram'
import {chord,curvature,extraFree,fixedX,moving,productArc,rootArea,rootKernel,shiftKernel,sliceWeight,triangleRange,variables} from './models24'

export function ProductRegion(){
  const [n,set]=useState(4),u=n/3
  const b=box(0,3,0,3,85,247,18,180)
  const edge=(c:number)=>trace(80,t=>{const p=productArc(c,t);return b.at(p.x,p.y)})
  const shell=(c:number)=>[...edge(1/3),...edge(c).reverse()]
  return <Diagram title="沿双曲线扫过对称区域" description="两条射线夹着一族双曲线，带色的部分关于对角线对称。"
    caption={'$xy\\le '+decimal(u,3)+'$ 的部分面积为 $'+decimal(productArc(u,0).area,4)+'$'}
    note={'沿对角线翻折，$x-y$ 的贡献恰好相消。改用 $u=xy,\\ v=y/x$，面积微元为 $du\\,dv/(2v)$。把右端推到 3，整块面积就是原积分。'}
    controls={<Slide label="乘积上限 u" value={n} set={set} min={1} max={9} display={decimal(u,3)}/>} reset={()=>set(4)}>
    <Axes x={85} y={180} left={68} right={275} top={8} bottom={191} yname=""/>
    <path d={region(shell(u))} fill={green} opacity=".25"/>
    <path d={region(shell(3))} fill="none" stroke={blue} strokeWidth={2}/>
    <Guideline pts={[b.at(0,0),b.at(2.55,2.55)]}/>
    <Stroke pts={edge(u)} color={gold}/>
    <text x="140" y="14" textAnchor="middle">y = 3x</text><text x="257" y="128">y = x/3</text>
    <text x="216" y="65">xy = 3</text>
  </Diagram>
}

export function TriangleRange(){
  const [n,set]=useState(8),s=n/3,v=triangleRange(s)
  const b=box(0,3,0,3,28,158,36,166),c=box(0,3,0,22,202,318,36,166)
  return <Diagram title="沿 x + y 不变的线段比较最值" description="左图在投影三角形内移动截线。右图表示每条截线上的最高值与最低值。"
    caption={'这条线段上，$'+decimal(v.low,4)+'\\le f\\le '+decimal(v.high,4)+'$'}
    note={'切平面为 $x+y+z=3$。固定 $s=x+y$，立方和等于 $s^3-3sxy$。两端取最大，中点取最小。最低点出现在 $s=8/3$，还要比较 $s=0,3$。'}
    legend={<><Key color={gold}>端点</Key><Key>中点</Key></>}
    controls={<Slide label="截线位置 s" min={0} max={9} value={n} set={set} display={n%3?n+'/3':String(s)}/>} reset={()=>set(8)}>
    <path d={region([b.at(0,0),b.at(3,0),b.at(0,3)])} stroke={blue} strokeWidth={1.8} fill={blue} fillOpacity=".12"/>
    <Stroke pts={[b.at(s,0),b.at(0,s)]} color={gold}/>
    <Point xy={b.at(s,0)} color={gold}/><Point xy={b.at(0,s)} color={gold}/><Point xy={b.at(s/2,s/2)}/>
    <text x="21" y="26">3</text><text x="155" y="184">3</text><text x="51" y="147" className="outlined">D</text>
    <path d="M202 32V166H322" fill="none" stroke={grid} strokeWidth="1.5"/>
    <Guideline pts={[c.at(s,0),c.at(s,v.high)]}/>
    <Stroke pts={c.graph(t=>triangleRange(t).high)} color={gold}/><Stroke pts={c.graph(t=>triangleRange(t).low)}/>
    <Point xy={c.at(s,v.high)} color={gold}/><Point xy={c.at(s,v.low)}/>
    <text x="199" y="184">0</text><text x="312" y="184">3</text><text x="281" y="26">最大 21</text>
    <text x="212" y="60">函数值</text>
  </Diagram>
}

export function RootIntegral(){
  const [n,set]=useState(70),[k,choose]=useState(0),x=1+n/100,u=4-x*x
  const b=k?box(0,3,0,3.5):box(1,2,0,11),f=k?shiftKernel:rootKernel
  const l=k?u:1,r=k?3:x
  return <Diagram title="换元后，右端点变成左端点" description="在原积分和换元后积分之间切换。累积的面积保持不变，活动端点的方向相反。"
    caption={'$x='+decimal(x)+'$ 对应 $u='+decimal(u,4)+'$，面积 $'+decimal(rootArea(x),4)+'$'}
    note={'初值给出 $y=2x^3$。令 $u=4-x^2$ 后，$2x\\,dx=-du$。负号用交换上下限处理，留下 $(4-u)\\sqrt u$。到 $x=2$ 时得到 $22\\sqrt3/5$。'}
    controls={<><Tabs label="积分变量" options={['原式 x','换元 u']} value={k} set={choose}/>
      <Slide label="原式上限 x" value={n} set={set} max={100} display={x.toFixed(2)}/></>} reset={()=>{set(70);choose(0)}}>
    <Axes x={b.left} y={b.bottom} yname="" xname="" bottom={184}/>
    <path d={region([b.at(l,0),...b.graph(f,l,r),b.at(r,0)])} fill={green} opacity=".23"/>
    <Stroke pts={b.graph(f,b.x0,b.x1,260)}/>
    <Stroke pts={[b.at(k?l:r,0),b.at(k?l:r,f(k?l:r))]} color={gold}/>
    <Point xy={b.at(k?l:r,f(k?l:r))} color={gold}/>
    <text x="24" y="197">{k?0:1}</text><text x="307" y="197">{k?3:2}</text>
    <text x={k?238:61} y="54">{k?'← u':'x →'}</text>
  </Diagram>
}

export function Curvature(){
  const [n,set]=useState(24),[k,choose]=useState(0),h=n/100,r=curvature(h)
  const b=box(-.57,.57,-1.9,-.39,30,304,21,166)
  const f=(s:number)=>k?fixedX(s):-Math.exp(s)
  return <Diagram title="把两个方向的弯曲分开看" description="取原点左右等距的两点，观察中间点和弦中点的高度差。"
    caption={'二阶差商分别约为 $'+decimal(r.xx,4)+'$、$'+decimal(r.yy,4)+'$'}
    note={(k?'固定 $x=0$，解 $z+1=y\\ln(1+z^2)$。对右侧乘积求两次导，零点处有两个相同的贡献。':'固定 $y=0$，曲线就是 $z=-e^x$。')+' 用两倍的弦中点高差除以 $h^2$ 估计二阶导数，两个方向相加趋于 $-1-2\\ln 2$。'}
    controls={<><Tabs label="截取方向" options={['沿 x 轴','沿 y 轴']} value={k} set={choose}/>
      <Slide label="半宽 h" value={n} set={set} min={1} max={50} display={h.toFixed(2)}/></>} reset={()=>{set(24);choose(0)}}
    legend={<><Key>截线</Key><Key color={gold}>弦</Key></>}>
    <Net area={b} x={[0]} y={[-1]}/>
    <Stroke pts={b.graph(f)}/>
    <Stroke pts={[b.at(-h,f(-h)),b.at(h,f(h))]} color={gold}/>
    {[-h,h].map(t=><Point xy={b.at(t,f(t))} color={gold} key={t}/>)}
    <Guideline pts={[b.at(0,-1),b.at(0,(f(-h)+f(h))/2)]} color={blue}/>
    <Point xy={b.at(0,-1)}/>
    <text x="41" y="187">−0.5</text><text x="162" y="187">0</text><text x="278" y="187">0.5</text>
    <text x="156" y="21">z</text>
  </Diagram>
}

export function Interpolate(){
  const [n,set]=useState(40),[show,toggle]=useState(0)
  const x=n/100,v=chord(x),b=box(0,1,-.135,.22,29,307,17,175)
  const linear=(t:number)=>show?0:chord(t).line,curve=(t:number)=>linear(t)+chord(t).gap
  const envelope=(sign:number)=>b.graph(t=>linear(t)+sign*chord(t).bound)
  return <Diagram title="用两端的权重抵消一阶项" description="灰色直线为端点连线。绿色曲线和直线的距离不会超过淡色包络，在另一个视图中减去直线。"
    caption={'$|f-L|='+decimal(v.gap,5)+'\\le '+decimal(v.bound,5)+'$'}
    note={'例取 $f(x)=x/10+(1-\\cos 2\\pi x)/(4\\pi^2)$。两端斜率相同。把左右泰勒式分别乘 $1-x$ 和 $x$，一阶项抵消。包络高度 $x(1-x)/2$ 的积分是 $1/12$。'}
    controls={<><Tabs label="误差视图" options={['函数与弦','只看误差']} value={show} set={toggle}/>
      <Slide label="右端权重 x" max={100} value={n} set={set} display={x.toFixed(2)}/></>} reset={()=>{set(40);toggle(0)}}>
    <path d={region([...envelope(1),...envelope(-1).reverse()])} fill={blue} opacity=".14"/>
    {[-1,1].map(d=><Guideline key={d} pts={envelope(d)} color={blue}/>)}
    <Stroke pts={b.graph(linear)} color="var(--axis)"/><Stroke pts={b.graph(curve)}/>
    <Stroke pts={[b.at(x,linear(x)),b.at(x,curve(x))]} color={gold} width={3}/>
    <Point xy={b.at(x,curve(x))} color={gold}/>
    <text x="26" y="190">0</text><text x="301" y="190">1</text>
  </Diagram>
}

function Band({volume}:{volume:boolean}){
  const [n,set]=useState(68),t=n*Math.LN2/100,v=moving(t,volume)
  const b=box(0,3,0,.22,26,313,24,161),k=volume?Math.PI:1
  const label=volume?'体积':'面积'
  return <Diagram title={volume?'两端的圆盘，哪端贡献更大':'右端多走一倍，何时恰好抵消'}
    description="蓝色代表左端损失，橙色代表右端增加。比较两根横条的长度，找出移动区间的最大积分。"
    caption={label+'约为 $'+decimal(v.amount,5)+'$，'+(n===100?'此时达到最大值':n<100?'增加量更大，继续向右移':'损失量更大，应向左退')}
    note={(volume?'截面积为 $\\pi xe^{-2x}$。图中纵轴按 $\\pi$ 为单位。':'高度为 $xe^{-2x}$。')+' 右端点的速度是左端的两倍，所以右端贡献要乘 2。两端恰好抵消时 $4e^{-2t}=1$。'}
    controls={<><Slide label="左端 t" value={n} set={set} min={5} max={200} display={n===100?'ln 2':decimal(t,4)}/>
      <button className="text-link accent" onClick={()=>set(100)}>移到平衡点</button></>} reset={()=>set(68)}
    height={238}>
    <Axes x={b.left} y={b.bottom} yname="" bottom={167}/>
    <path d={region([b.at(t,0),...b.graph(sliceWeight,t,2*t),b.at(2*t,0)])} fill={green} opacity=".26"/>
    <Stroke pts={b.graph(sliceWeight)}/>
    {[t,2*t].map((a,i)=><g key={i}>
      <Stroke pts={[b.at(a,0),b.at(a,sliceWeight(a))]} color={i?gold:blue} width={2.8}/>
      <Point xy={b.at(a,sliceWeight(a))} color={i?gold:blue}/>
      <text x={b.X(a)+(i?5:-5)} y="178" textAnchor={i?'start':'end'}>{i?'2t':'t'}</text>
    </g>)}
    {[v.loss,v.gain].map((q,i)=><g key={i}>
      <text x="17" y={202+i*22}>{i?'右端增加':'左端损失'}</text>
      <rect x="79" y={192+i*22} width={q/k*453} height="9" rx="3" fill={i?gold:blue}/>
      <text x="316" y={202+i*22} textAnchor="end">{decimal(q,4)}</text>
    </g>)}
  </Diagram>
}
export function BandVolume(){return <Band volume/>}
export function BandArea(){return <Band volume={false}/>}

export function Operators(){
  const [a,set]=useState(8),[b,choose]=useState(5)
  const u=a/5,v=b/5,area=box(0,.8,-.8,1.2,29,290,23,170)
  const pos=(u:number,v:number)=>{const q=variables(u,v);return area.at(q.x,q.y)}
  return <Diagram title="把两个方向的导数换成偏导" description="两组平行线交成斜网格。改变 u，点沿着 v 不变的方向移动，反之亦然。"
    caption={'$u='+decimal(u)+',\\ v='+decimal(v)+'$，$f_u='+decimal(variables(u,v).fu,4)+'$'}
    note={'只改变 $u$ 时 $(x,y)$ 沿 $(1,3)$ 方向，只改变 $v$ 时沿 $(1,-2)$ 方向。两个算子分别为 $5\\partial_u,5\\partial_v$，乘起来给出 $25f_{uv}=1$。'}
    legend={<><Key>固定 v</Key><Key color={blue}>固定 u</Key></>}
    controls={<><Slide label="u = 2x + y" value={a} set={set} max={10} display={u.toFixed(1)}/>
      <Slide label="v = 3x − y" value={b} set={choose} max={10} display={v.toFixed(1)}/></>} reset={()=>{set(8);choose(5)}}>
    <Axes x={area.left} y={area.Y(0)}/>
    {[0,.5,1,1.5,2].map(h=><g key={h}>
      <Stroke pts={[pos(0,h),pos(2,h)]} color={grid} width={1.3}/>
      <Stroke pts={[pos(h,0),pos(h,2)]} color={grid} width={1.3}/>
    </g>)}
    <Stroke pts={[pos(0,v),pos(2,v)]}/><Stroke pts={[pos(u,0),pos(u,2)]} color={blue}/>
    <Point xy={pos(u,v)} color={gold}/>
    <text x="176" y="25">(1, 3)</text><text x="176" y="176">(1, −2)</text>
  </Diagram>
}

export function Freedom(){
  const [i,choose]=useState(1),[k,set]=useState(4),[l,pick]=useState(3)
  const b=box(-1,1,-1,1,88,248,19,179),t=k/10,s=l/10,p=extraFree(i,t,s)
  return <Diagram title="把自由变量放在同一张图里" description="横坐标为 t，纵坐标为第三分量。绿色直线是第一组方程的解，第二组的解可能充满平面。"
    caption={'$x=('+p.x.map(v=>decimal(v)).join(',')+')^T$，'+(p.aOk?'两组都满足':p.bOk?'只满足第二组':'两组都不满足')}
    note={'先满足第二组的第一、三行，再检查 $(a-1)(x_3+t)=0$。第一组始终要求 $x_3=-t$。选 $a=1$，把点移出绿线，就找到了第二组独有的解。'}
    controls={<><Tabs label="参数 a" options={['a = 0','a = 1','a = 2']} value={i} set={choose}/>
      <Slide label="自由变量 t" min={-10} max={10} value={k} set={set} display={t.toFixed(1)}/>
      <Slide label="第三分量" min={-10} max={10} value={l} set={pick} display={s.toFixed(1)}/></>} reset={()=>{set(4);pick(3);choose(1)}}>
    {i===1?<rect x="88" y="19" width="160" height="160" fill={blue} opacity=".18"/>:<Stroke pts={[b.at(-1,1),b.at(1,-1)]} color={blue} width={8}/>}
    <Net area={b} x={[-1,-.5,.5,1]} y={[-1,-.5,.5,1]}/>
    <Axes x={168} y={99} xname="t" yname="x₃"/>
    <Stroke pts={[b.at(-1,1),b.at(1,-1)]}/>
    <Guideline pts={[b.at(t,-t),b.at(t,s)]} color={gold}/>
    <Point xy={b.at(t,s)} color={gold} r={5}/><text x="251" y="184">x₃ = −t</text>
    <text x="27" y="37" fill={blue}>{i===1?'整片':'同线'}</text>
  </Diagram>
}
