import {useState} from 'react'
import {Axes,blue,gold,green,grid,decimal} from './Frame'
import {box,Diagram,Guideline,Key,Net,Point,region,Slide,Stroke,Tabs} from './Diagram'
import {arcLength,decays,expEstimate,meanValue,oddSeries,sections,smallStep,squareValue} from './models22'

export function Asymptote(){
  const [n,set]=useState(40),[i,choose]=useState(0)
  const x=n/4,b=box(0,25,0,i?3:51,32,301,20,162),f=(x:number)=>i?decays(x).tail:decays(x).y
  return <Diagram title="曲线靠近直线时，单独看剩下的距离" description="切换到差值图后，指数项从左端的 e 趋向零。"
    caption={'$y-2x=e^{1-\\sqrt x}\\approx '+decimal(decays(x).tail,5)+'$'}
    note={'取特解 $2x$，齐次解只带来一个衰减项。判断斜渐近线必须看差是否趋于零。左端的空心点表示右极限为 $e$，所以那里没有竖直渐近线。'}
    legend={<><Key>{i?'差值':'完整解'}</Key><Key color={blue} dash>{i?'趋于 0':'直线 y = 2x'}</Key></>}
    controls={<><Tabs label="观察纵坐标" options={['原曲线','减去 2x']} value={i} set={choose}/>
      <Slide label="横坐标" min={1} max={100} value={n} set={set} display={x.toFixed(2)}/></>} reset={()=>{set(40);choose(0)}}>
    <Axes x={32} y={162} yname="" bottom={170}/>
    <Guideline pts={[b.at(x,f(x)),b.at(x,0)]}/>
    <Stroke pts={b.graph(f,0,25,200)}/>
    <Guideline pts={[b.at(0,0),b.at(25,i?0:50)]} color={blue}/>
    <Point xy={b.at(x,f(x))} color={gold}/><Point xy={b.at(0,f(0))} open/>
    <text x="25" y="186">0</text><text x="289" y="186">25</text>
  </Diagram>
}

export function SmallSteps(){
  const [n,set]=useState(36),[i,choose]=useState(1),x=n/100,m=i-2,v=smallStep(x,m)
  const b=box(0,.8,.74,1.48,37,301,22,157)
  return <Diagram title="两个自变量的增量都相当于 x²" description="把两个增量先分别除以 x²。缩小步长，曲线从两侧向 1 靠拢。"
    caption={'试取斜率 $'+m+'$，商约为 $'+decimal(v.limit,5)+'$'}
    note={'先由分子趋零推出 $f(1)=0$。再用线性函数 $f(u)=m(u-1)$ 试算。图上两条曲线都趋于 1，故原式趋于 $-2m$。正式计算只需在 1 处可导。'}
    legend={<><Key>指数增量 / x²</Key><Key color={blue}>正弦平方 / x²</Key></>}
    controls={<><Tabs label="斜率 m" options={['−2','−1','0']} value={i} set={choose}/>
      <Slide label="距离 |x|" value={n} set={set} min={1} max={80} display={x.toFixed(2)}/></>} reset={()=>{set(36);choose(1)}}>
    <Net area={b} x={[]} y={[1]}/><Guideline pts={[b.at(x,.74),b.at(x,1.48)]}/>
    {(['a','b'] as const).map((k,i)=><g key={k}>
      <Stroke pts={b.graph(t=>smallStep(t,m)[k])} color={i?blue:green}/>
      <Point xy={b.at(x,v[k])} color={gold}/>
    </g>)}
    <Point open xy={b.at(0,1)}/><text x="18" y={b.Y(1)+4}>1</text>
    <text x="32" y="182">0</text><text x="291" y="182">0.8</text>
  </Diagram>
}

export function ArcLength(){
  const [n,set]=useState(70),x=1+(Math.E-1)*n/100,r=arcLength(x)
  const a=box(1,Math.E,0,1.54,22,151,38,159),b=box(1,Math.E,0,1.65,188,316,38,159)
  const y=(v:number)=>arcLength(v).height,speed=(v:number)=>arcLength(v).speed
  return <Diagram title="左边的弧长等于右边的面积" description="左图为所求曲线及当下切线。右图把每一步弧长与水平步长之比画成高度。"
    caption={'斜率 $'+decimal(r.slope,4)+'$，累计长度 $'+decimal(r.distance,5)+'$'}
    note={'解得 $y=x^2/4-(\\ln x)/2$。由于 $x>0$，$\\sqrt{1+(y^\\prime)^2}$ 可直接化成 $(x+1/x)/2$。右图的阴影一直累积到 $e$。'}
    controls={<Slide label="右端点 x" max={100} value={n} set={set} display={n===100?'e':decimal(x,3)}/>} reset={()=>set(70)}>
    <path d="M22 35V159H156M188 35V159H321" stroke={grid} fill="none" strokeWidth={1.5}/>
    <Stroke pts={a.graph(y)} color={grid}/><Stroke pts={a.graph(y,1,x)}/>
    <Stroke pts={a.graph(t=>r.height+r.slope*(t-x),x-.2,x+.2)} color={gold}/>
    <Point xy={a.at(x,r.height)}/>
    <path d={region([b.at(1,0),...b.graph(speed,1,x),b.at(x,0)])} fill={blue} opacity=".2"/>
    <Stroke pts={b.graph(speed)} color={blue}/><Point xy={b.at(x,r.speed)} color={gold}/>
    {[a,b].map(p=><g key={p.left}><text x={p.left-3} y="180">1</text><text x={p.right-2} y="180">e</text></g>)}
    <text x="65" y="23">曲线</text><text x="210" y="23">单位横距弧长</text>
  </Diagram>
}

export function AverageHeight(){
  const [k,choose]=useState(2),[n,set]=useState(82),c=k-1,h=n/100,v=meanValue(c,h)
  const b=box(-1,1,k===0?-.33:-.15,k===0?.12:k===1?1.2:2.2,25,310,19,173)
  return <Diagram title="平均高度与中点高度相差多少" description="固定中点为零，改变半宽。橙色水平线为区间平均值，绿色点为中点。"
    caption={'平均值减中点值，再除以 $h^2$，得 $'+decimal(v.ratio,5)+'$'}
    note={'用 $f(t)=ct^2+t^4$ 演示。平均值减中点值是 $ch^2/3+h^4/5$。让半宽趋零，二阶导数的贡献会留下 $f^{\\prime\\prime}(0)/6$。'+(k===0?'此时不等式不成立。':'')}
    legend={<><Key>函数</Key><Key color={gold}>区间平均值</Key></>}
    controls={<><Tabs label="二次项系数" options={['c = −1','c = 0','c = 1']} value={k} set={choose}/>
      <Slide label="区间半宽 h" min={1} max={100} value={n} set={set} display={h.toFixed(2)}/></>} reset={()=>{set(82);choose(2)}}>
    <Axes x={b.X(0)} y={b.Y(0)} xname="" yname="" bottom={181}/>
    <path d={region([b.at(-h,0),...b.graph(v.f,-h,h),b.at(h,0)])} fill={green} opacity=".19"/>
    <Stroke pts={b.graph(v.f)}/><Stroke pts={[b.at(-h,v.average),b.at(h,v.average)]} color={gold} width={2.8}/>
    {[-h,h].map(x=><Guideline key={x} pts={[b.at(x,b.y0),b.at(x,b.y1)]}/>)}
    <Point xy={b.at(0,0)}/><text x="19" y="191">−1</text><text x="305" y="191">1</text>
  </Diagram>
}

export function SaddleSlices(){
  const [n,set]=useState(34),s=n/100,q=sections(s)
  const b=box(-.6,.6,-.156,.108,28,305,24,168)
  return <Diagram title="经过同一个驻点，两条截线一高一低"
    description="在点 (1,1) 附近，顺着两个变量同增的方向为峰，沿总和不变的方向为谷。"
    caption={'同增方向差值 $'+decimal(q.along,5)+'$，等和方向差值 $'+decimal(q.across,5)+'$'}
    note={'先固定 $u+v$，就能把题设的偏导差变成一元导数。求出 $f=(u^2+v^2)e^{-u-v}$ 后，沿两条直线比较与 $f(1,1)$ 的差，确认该点是鞍点。'}
    legend={<><Key>(1+s, 1+s)</Key><Key color={blue}>(1+s, 1−s)</Key></>}
    controls={<Slide label="参数 s" min={-60} max={60} value={n} set={set} display={s.toFixed(2)}/>} reset={()=>set(34)}>
    <Axes x={b.X(0)} y={b.Y(0)} yname="增量" xname="s"/>
    <Guideline pts={[b.at(s,q.along),b.at(s,q.across)]}/>
    {(['along','across'] as const).map((k,i)=><g key={k}>
      <Stroke pts={b.graph(t=>sections(t)[k])} color={i?blue:green}/>
      <Point xy={b.at(s,q[k])} color={gold}/>
    </g>)}
    <text x={b.X(0)+9} y={b.Y(0)+19} className="outlined">0</text>
  </Diagram>
}

export function EndpointSeries(){
  const [n,set]=useState(5),[k,pick]=useState(10),x=k/10,v=oddSeries(x,n)
  const b=box(-1,1,1.66,2.08,30,303,23,164)
  return <Diagram title="两串偶次幂在端点表现不同" description="观察部分和趋向和函数。两端交错部分收敛较慢，零点始终为二。"
    caption={'$S_{'+n+'}='+decimal(v.total,5)+'$，和函数 $S='+decimal(v.target,5)+'$'}
    note={'先乘 $x$。两列奇次幂分别累积成 $\\arctan x$ 和 $\\ln((2+x)/(2-x))$。在 $\\pm1$，第一列只条件收敛，第二列绝对收敛。零点需单独回代。'}
    controls={<><Slide label="保留项数" min={1} max={40} value={n} set={set}/>
      <Slide label="横坐标" min={-10} max={10} value={k} set={pick} display={x.toFixed(1)}/></>}
    reset={()=>{set(5);pick(10)}} legend={<><Key>和函数</Key><Key color={gold} dash>前 n 项</Key></>}>
    <Net area={b} x={[-1,0,1]} y={[1.8,1.9,2]}/>
    <Stroke pts={b.graph(t=>oddSeries(t,n).target)}/>
    <Guideline pts={b.graph(t=>oddSeries(t,n).total,-1,1,210)} color={gold}/>
    <Point xy={b.at(x,v.target)}/><Point xy={b.at(x,v.total)} color={gold} r={3}/>
    <text x="14" y={b.Y(2)+4}>2</text>
    {[-1,0,1].map(t=><text x={b.X(t)} y="186" key={t} textAnchor="middle">{t}</text>)}
  </Diagram>
}

export function RankOne(){
  const [u,set]=useState(0),[v,pick]=useState(3),[k,offset]=useState(7)
  const b=box(-1,1,-5,5,46,280,19,174),t=u/10,s=v/10,d=k/10
  const line=(x:number)=>-2*x-3*t,z=line(s)+d,r=squareValue(z,s,t)
  return <Diagram title="零平面上的每个点都消去同一个平方" description="固定第三坐标后，零平面截成一条直线。移动第二坐标和竖直偏移量，观察二次型的值。"
    caption={'$x=('+[z,s,t].map(a=>decimal(a)).join(',')+')^T$，$f='+decimal(r.f,3)+'$'}
    note={'矩阵是 $vv^T$，其中 $v=(1,2,3)^T$。彩色竖线长为 $|v^Tx|$，到零平面的垂直距离为它除以 $\\sqrt{14}$。把偏移设为 0，再任取另两个分量。'}
    controls={<><Slide label="第三分量" min={-6} max={6} value={u} set={set} display={t.toFixed(1)}/>
      <Slide label="第二分量" min={-10} max={10} value={v} set={pick} display={s.toFixed(1)}/>
      <Slide label="竖直偏移" min={-10} max={10} value={k} set={offset} display={d.toFixed(1)}/></>}
    reset={()=>{set(0);pick(3);offset(7)}}>
    <Axes x={b.X(0)} y={b.Y(0)} xname="x₂" yname="x₁" bottom={179}/>
    <Net area={b} x={[-1,-.5,.5,1]} y={[-4,-2,2,4]}/>
    <Stroke pts={b.graph(line)}/>
    <Stroke pts={[b.at(s,line(s)),b.at(s,z)]} color={gold} width={3}/>
    <Point xy={b.at(s,line(s))}/><Point xy={b.at(s,z)} color={gold} open={d===0}/>
    <text x="42" y="193">−1</text><text x="276" y="193">1</text>
  </Diagram>
}

export function ExponentialMean(){
  const [n,set]=useState(8),[k,pick]=useState(36),t=k/10,p=expEstimate(t,n)
  const b=box(.4,6,0,1.1,31,301,20,166)
  return <Diagram title="把第二组样本除以二，再合并求平均" description="改变最后一个观测，峰值位置随标准化后的均值变化。当前参数下的似然除以最大似然，取值不超过 1。"
    caption={'$\\hat\\theta='+decimal(p.best)+'$，相对似然为 $'+decimal(p.ratio,5)+'$'}
    note={'示例 $X=(1,2,3),\\ Y=(4,'+n+')$。将 $Y$ 除以 2 后，五个观测的均值参数都是 $\\theta$。合并总和 $T='+decimal(p.sum)+'$，似然峰在 $T/5$，估计量方差为 $\\theta^2/5$。'}
    legend={<><Key>相对似然</Key><Key color={gold} dot>估计值</Key><Key color={blue} dot>试探值</Key></>}
    controls={<><Slide label="观测 Y₂" min={2} max={16} value={n} set={set}/>
      <Slide label="试探参数" min={4} max={60} value={k} set={pick} display={t.toFixed(1)}/></>} reset={()=>{set(8);pick(36)}}>
    <Axes x={31} y={166} bottom={175} yname="" xname="θ"/>
    <Stroke pts={b.graph(x=>expEstimate(x,n).ratio)}/>
    <Guideline pts={[b.at(.4,1),b.at(p.best,1),b.at(p.best,0)]} color={gold}/>
    <Guideline pts={[b.at(t,0),b.at(t,p.ratio)]} color={blue}/>
    <Point xy={b.at(t,p.ratio)} color={blue}/><Point xy={b.at(p.best,1)} color={gold}/>
    <text x="14" y={b.Y(1)+4}>1</text><text x="23" y="192">0.4</text><text x="299" y="192">6</text>
  </Diagram>
}
