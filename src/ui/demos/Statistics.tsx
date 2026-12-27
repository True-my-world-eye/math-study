import {useState} from 'react'
import {normalQuantile} from '../../labs/stat'
import {Axes,green,blue,gold,muted,decimal} from './Frame'
import {Diagram,Guideline,Key,Point,Slide,Stroke,Tabs,box,bound,region,site,trace,type XY} from './Diagram'
import {deduct,estimator,testErrors,uniformCut} from './chance'

export function Maximum(){
  const [n,set]=useState(3)
  const [u,move]=useState(500)
  // Parameterize c relative to the minimizer so the two landmarks are selectable exactly.
  const base=estimator(n,1)
  const c=base.best+u/500*(base.unbiased-base.best)
  const low=base.best-2.5*(base.unbiased-base.best),high=2*base.best-low
  const {bias,variance,risk}=estimator(n,c)
  const f=(z:number)=>estimator(n,z).risk
  const range=f(high)-f(base.best)
  const m=box(low,high,Math.max(0,f(base.best)-.19*range),f(high)+.07*range,35,293,23,158)
  const label=u===500?'无偏':u===0?'最小误差':decimal(c,4)
  return <Diagram title="无偏值和均方误差最低点差多远" description="将均方误差除以参数平方后得到开口向上的抛物线。无偏点在最小点右边。"
    caption={'$h(c)/\\theta^2\\approx '+decimal(risk,6)+'$'}
    note={'将参数取为一。此时偏差约 '+decimal(bias,5)+'，方差约 '+decimal(variance,5)+'。均方误差等于方差加偏差的平方。图中只放大最低点附近。'}
    legend={<><Key color={gold} dot>当前系数</Key><Key dot>最小值</Key><Key color={blue} dot>无偏</Key></>}
    controls={<>
      <Slide label="样本量 n" min={1} max={25} value={n} set={set}/>
      <Slide label="系数 c" min={-1250} max={1250} step={10} value={u} set={move} display={decimal(c,5)+(u===500||u===0?' · '+label:'')}/>
      <Tabs label="比较两种系数" value={[0,500].indexOf(u)} options={['均方误差最小','无偏']} set={i=>move(i*500)}/>
    </>} reset={()=>{set(3);move(500)}}
    onPoint={x=>move(Math.round(bound((x-164)/129,-1,1)*125)*10)}>
    <path d="M35 13V158H310" fill="none" stroke={muted}/>
    <text x="46" y="16">均方误差</text><text x="311" y="151">c</text>
    <Stroke pts={m.graph(f)}/>
    {[[base.best,'最小'],[base.unbiased,'无偏']].map(([z,k],i)=>{
      const x=Number(z),color=i?blue:green
      return <g key={i}>
        <Guideline color={color} pts={[[m.X(x),158],m.at(x,f(x))]}/>
        <Point xy={m.at(x,f(x))} color={color} r={5}/>
        <text x={m.X(x)} y="181" className="outlined" fill={color} textAnchor="middle">{k}</text>
      </g>
    })}
    <circle cx={m.X(c)} cy={m.Y(risk)} r="7" stroke={gold} strokeWidth={2} fill="none"/>
  </Diagram>
}

export function Deductible(){
  const [n,set]=useState(100)
  const {lambda,expected,p,prob}=deduct(n)
  const a=box(0,14,0,1,28,310,34,173)
  const scale=Math.max(...Array.from({length:15},(_,i)=>prob(i)))
  const height=(v:number)=>v/scale*123
  const peak=Math.floor(lambda)
  return <Diagram title="免赔额改变后，一年有多少次赔付" description="原损失到达次数服从参数为八的泊松分布，理赔次数的均值随免赔额提高而降低。"
    caption={'$P(Y>0)\\approx '+decimal(p,4)+'$　$8p\\approx '+decimal(lambda,4)+'$'}
    note={'平均每次损失对应的赔付额约为 '+decimal(expected,2)+'。图中只画零到十四次，纵向按最高柱缩放。'+(n===100?' 原题的参数是二。':' 当前为改动免赔额的变式。')}
    controls={<><Slide label="免赔额" max={300} step={5} value={n} set={set}/>
      <Tabs label="比较免赔额" options={['0','100','200']} value={[0,100,200].indexOf(n)} set={i=>set(i*100)}/></>} reset={()=>set(100)}>
    <path d="M15 173H324" stroke={muted}/>
    {Array.from({length:15},(_,k)=>{
      const x=a.X(k),h=height(prob(k)),hot=peak===k||Number.isInteger(lambda)&&k===peak-1
      return <g key={k}>
        <rect x={x-7} y={173-h} width={14} height={h} rx={2} fill={hot?gold:green} opacity={hot?1:.66}/>
        <text x={x} y={192} textAnchor="middle">{k}</text>
      </g>
    })}
    <text x={bound(a.X(peak),49,275)} y={33} textAnchor="middle" fill={gold}>峰值概率 {decimal(scale,3)}</text>
  </Diagram>
}

export function UniformTrapezium(){
  const [m,choose]=useState(0),[n,set]=useState(125)
  const x=n/100,horizontal=!m
  const {length,marginal,conditional}=uniformCut(x,horizontal)
  const a=box(0,2,0,2,84,235,24,175)
  const s=horizontal?a.at(0,x):a.at(x,0),e=horizontal?a.at(length,x):a.at(x,length)
  return <Diagram title="把条件固定成一条截线" description="梯形区域内横向条件截线总是随高度缩短，纵向条件截线则先不变后缩短。"
    caption={'截线长度 $'+decimal(length,3)+'$'} note={'整个区域面积为三。边缘密度等于截线长度除以三，约为 '+decimal(marginal,4)+'。截线上均匀分布，条件密度是其长度的倒数，约为 '+decimal(conditional,4)+'。'}
    controls={<><Tabs label="已知条件" value={m} options={['固定 y','固定 x']} set={choose}/>
      <Slide label={horizontal?'高度 y':'横坐标 x'} min={1} max={199} value={n} set={set} display={decimal(x)}/></>}
    onPoint={(u,v)=>set(Math.round(bound((horizontal?175-v:u-84)/151,.005,.995)*200))}
    reset={()=>{set(125);choose(0)}}>
    <Axes x={84} y={175} left={60} top={7} bottom={185} right={279}/>
    <path d={region([a.at(0,0),a.at(2,0),a.at(1,2),a.at(0,2)])} stroke={green} strokeWidth={1.8} fill={green} fillOpacity=".15"/>
    <Guideline pts={[a.at(1,0),a.at(1,2)]}/>
    <text x="72" y="28" textAnchor="end">2</text>
    {[0,1,2].map(i=><text key={i} x={a.X(i)} y={194} textAnchor="middle">{i}</text>)}
    <Stroke pts={[s,e]} color={gold} width={3}/>
    <Point xy={s} color={gold}/><Point xy={e} color={gold}/>
    <text x={217} y={54} fill={green} className="outlined">y = 4 − 2x</text>
  </Diagram>
}

export function Disk(){
  const [mode,pick]=useState(0)
  const [n,set]=useState(75)
  const t=n/100,c=site(161,102),r=83
  const X=161+r*t,Y=102-r*t
  const theta=Math.acos(t)
  const cap=(angle:number)=>trace(80,u=>c(r,angle+(2*u-1)*theta))
  const joint=t<Math.SQRT1_2?[[X,Y] as XY,...trace(64,u=>c(r,Math.asin(t)+(2*theta-Math.PI/2)*u))]:[]
  return <Diagram title="圆盘对称，还能独立吗" description="两个边缘的正概率区域未必相交。改看半径平方，可以把事件写成一个小圆盘。"
    caption={mode?'$P(Z\\le '+decimal(t)+')='+decimal(t*t,4)+'$':'$2t^2='+decimal(2*t*t,4)+(t>=Math.SQRT1_2?'\\ge1':'<1')+'$'}
    note={mode?'事件是半径不超过 $\\sqrt z$ 的圆。密度随半径增加，概率按半径四次方增长。':joint.length?'两块区域还有交集。继续提高门槛，观察两条边界的交点何时离开圆盘。':'两个单独事件仍有正概率，但不可能同时成立。这个反例足以否定独立性。'}
    controls={<><Tabs label="选择观察问题" value={mode} options={['看交集','看半径平方']} set={pick}/>
      <Slide label={mode?'阈值 z':'共同门槛 t'} min={1} max={99} value={n} set={set} display={decimal(t)}/></>}
    legend={mode?<Key dot>半径平方不超过 z</Key>:<><Key color={blue} dot>X &gt; t</Key><Key dot>Y &gt; t</Key><Key color={gold} dot>交集</Key></>}
    reset={()=>{pick(0);set(75)}}>
    <Axes x={161} y={102} left={43} right={286} top={6} bottom={196}/>
    <circle cx={161} cy={102} r={r} fill="none" stroke={muted} strokeWidth={2}/>
    {mode?<><circle cx={161} cy={102} r={r*Math.sqrt(t)} fill={green} fillOpacity=".2" stroke={green} strokeWidth={1.8}/><Stroke pts={[[161,102],c(r*Math.sqrt(t),.81)]} color={gold}/></>:<>
      <path d={region(cap(0))} fill={blue} fillOpacity=".35" stroke={blue}/>
      <path d={region(cap(Math.PI/2))} fill={green} fillOpacity=".35" stroke={green}/>
      {joint.length>0&&<path d={region(joint)} fill={gold} fillOpacity=".52" stroke={gold}/>}
      <Guideline pts={[[X,102],[X,Y],[161,Y]]} color={gold}/>
      <Point xy={[X,Y]} color={gold}/>
      <text x={X+11} y={Y+4} fill={gold} className="outlined">(t, t)</text>
    </>}
  </Diagram>
}

export function Rejection({id}:{id:string}){
  const fixed=id.includes('2021')
  const [k,set]=useState(fixed?110:16)
  const [j,choose]=useState(0)
  const alpha=[.05,.01,.1][j]
  const sd=fixed?.5:Math.sqrt(2/k)
  const z=normalQuantile(1-alpha)
  const point=fixed?k/10:1+sd*z
  const area=box(fixed?8.3:1-3.4*sd,fixed?13.3:1+3.4*sd,0,1,19,317,34,164)
  const bell=(mu:number)=>(x:number)=>Math.exp(-.5*((x-mu)/sd)**2)
  const {alpha:p,beta}=testErrors(point)
  return <Diagram title={fixed?'同一个拒绝域，两种错误在哪边':'均值的标准差会随样本量缩小'}
    description="竖线右侧为拒绝域。边界原假设下的右尾是一类错误，备择分布下的左侧是二类错误。"
    caption={fixed?'$\\alpha\\approx '+decimal(p,4)+'$　$\\beta\\approx '+decimal(beta,4)+'$':'$1+\\sqrt{2/n}\\,Z_\\alpha\\approx '+decimal(point,4)+'$'}
    note={fixed?(k===110?'题设门槛为十一。':'门槛已改为变式。')+' 一类错误看均值为十时的右尾，二类错误看均值为十一点五时的左尾。提高门槛，前者减小、后者增大。':'把刻度放在样本均值的尺度上。尾概率不变时，提高样本量会让临界点靠近一。图横向按标准差缩放。'}
    legend={<><Key>原假设边界</Key>{fixed&&<Key color={blue}>备择分布</Key>}<Key color={gold} dash>拒绝门槛</Key></>}
    controls={fixed?<><Slide label="拒绝门槛" min={95} max={120} value={k} display={decimal(point)} set={set}/><Tabs label="常用门槛" options={['10','11','12']} value={[100,110,120].indexOf(k)} set={i=>set(100+10*i)}/></>:<>
      <Slide label="样本量 n" min={2} max={100} value={k} set={set}/>
      <Tabs label="一类错误概率" value={j} options={['α = 5%','1%','10%']} set={choose}/></>}
    reset={()=>{set(fixed?110:16);choose(0)}}>
    <path d="M14 164H322" stroke={muted}/>
    {(fixed?[10,11.5]:[1]).map((mu,i)=>{
      const color=i?blue:green
      const a=i?area.x0:point,b=i?point:area.x1
      return <g key={mu}>
        <path d={region([area.at(a,0),...area.graph(bell(mu),a,b),area.at(b,0)])} fill={color} fillOpacity=".38"/>
        <Stroke pts={area.graph(bell(mu))} color={color}/>
        <text x={area.X(mu)} y="21" fill={color} textAnchor="middle">μ = {mu}</text>
      </g>
    })}
    <Guideline pts={[area.at(point,0),area.at(point,1.03)]} color={gold}/>
    <text x={area.X(point)} y={186} textAnchor="middle" fill={gold}>{decimal(point,3)}</text>
  </Diagram>
}

export function Empirical({id}:{id:string}){
  const actual=id.includes('1987')
  const [n,set]=useState(2)
  const samples=actual?[1,1,2,2,2,3,3,3,3,3]:[1,1.5,2,2,2.5,3,3.5,3.5]
  const cdf=(x:number)=>samples.filter(t=>t<=x).length/samples.length
  const m=box(0,4,0,1,39,294,30,158)
  const xs=[0,...new Set(samples),4]
  return <Diagram title={actual?'分布函数在哪些点完成跳跃':'把一组观测累计成阶梯'}
    description="图中实心点为在该点的值，空心点表示左极限。"
    caption={actual?'$F('+decimal(n)+')='+decimal(cdf(n),3)+'$':'$F_n('+decimal(n)+')='+samples.filter(t=>t<=n).length+'/'+samples.length+'$'}
    note={actual?'把概率质量写成十个等重单位。分布函数在每个跳点取右边一段的值。':'用八个示例观测。在阈值处的观测也计入。经验分布是独立指示变量的平均，在固定点的方差为 $F(x)[1-F(x)]/n$。'}
    controls={<Slide label="阈值 x" min={0} max={4} value={n} step={.05} set={set}/>}
    onPoint={x=>set(Math.round(80*bound((x-39)/255,0,1))/20)} reset={()=>set(2)}>
    <Axes x={39} y={158} yname="" bottom={166}/>
    {[0,.5,1].map(t=><text key={t} x={31} y={m.Y(t)+4} textAnchor="end">{t}</text>)}
    {[1,2,3,4].map(t=><text key={t} x={m.X(t)} y="179" textAnchor="middle">{t}</text>)}
    {xs.slice(0,-1).map((a,i)=><g key={a}>
      <Stroke pts={[m.at(a,cdf(a)),m.at(xs[i+1],cdf(a))]}/>
      {i>0&&<Point xy={m.at(a,cdf(a))}/>}
      {xs[i+1]<4&&<Point xy={m.at(xs[i+1],cdf(a))} open/>}
    </g>)}
    <Guideline pts={[[m.X(n),163],[m.X(n),19]]} color={gold}/>
    <circle cx={m.X(n)} cy={m.Y(cdf(n))} r={6} fill="none" stroke={gold} strokeWidth={2}/>
    {samples.map((u,i)=><Point key={i} xy={[57+21*i,194]} color={u<=n?gold:muted} r={4.6}/>)}
    <text x="285" y="199">{samples.filter(x=>x<=n).length} / {samples.length}</text>
  </Diagram>
}

export function GeometricMLE(){
  const [s,set]=useState(6)
  const [n,choose]=useState(4)
  const q=s/(s+n)
  const raw=(x:number)=>x**s*(1-x)**n
  const rel=(x:number)=>raw(x)/raw(q)
  const g=box(0,1,0,1,35,299,38,164)
  return <Diagram title="改变样本和，似然峰沿着参数轴移动" description="固定总和与样本数后，相对似然的最大值恰好落在矩估计对应的参数处。"
    caption={'$\\hat q\\approx '+decimal(q,4)+'$　$\\hat\\theta\\approx '+decimal(-Math.log(q),4)+'$'}
    note="横轴是 q，纵向除以本组数据的最大似然值以方便比较。样本和保持正数，峰值在开区间内。"
    controls={<><Slide label="观测个数 n" min={1} max={10} value={n} set={choose}/>
      <Slide label="样本和 S" min={1} max={24} value={s} set={set}/></>} reset={()=>{set(6);choose(4)}}>
    <Axes x={35} y={164} xname="q" yname=""/>
    <Guideline color={gold} pts={[g.at(q,0),g.at(q,1)]}/>
    <Stroke pts={g.graph(rel,0,1,224)}/>
    <Point xy={g.at(q,1)} color={gold}/>
    <text x={g.X(q)} y="23" className="outlined" fill={gold} textAnchor="middle">峰值</text>
    {[0,.5,1].map(x=><text key={x} x={g.X(x)} y="188" textAnchor="middle">{x}</text>)}
  </Diagram>
}
