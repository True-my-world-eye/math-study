import {useState} from 'react'
import {Axes,blue,decimal,gold,green,muted} from './Frame'
import {angle,bound,box,Diagram,Guideline,Key,Point,region,Slide,Stroke,Tabs} from './Diagram'
import {damped,decay} from './compareValues'
const pi=Math.PI
function precise(x:number){
  return Math.abs(x)<.00001?x.toExponential(3).replace('e-',' × 10^−'):decimal(x,7)
}

export function Damped(){
  const [n,pick]=useState(2),[sign,change]=useState(0),[zoom,focus]=useState(1)
  const {partial,full,last,rest}=damped(n,!!sign)
  const {X,Y,at,graph}=box(0,5,-(sign?.385:.14),.40,20,309,19,174)
  const f=(x:number,i:number)=>Math.exp(-pi*(x-(zoom?i:0)))*Math.sin(pi*x)*(sign?1:i%2?-1:1)
  const choose=(x:number)=>pick(bound(Math.ceil((x-20)/289*5),1,5))
  const g=sign?'I':'S'
  const q=sign?'-e^{-\\pi}':'e^{-\\pi}'
  const power=n-1
  const cols=(i:number)=>i>=n?muted:i===n-1?gold:sign&&i%2?blue:green
  const bases=Array.from({length:5},(_,i)=>i)
  return <Diagram title="平移一瓣，缩小多少" description="每一瓣的面积绝对值都是前一瓣的约百分之四点三。可分别按原比例与每瓣放大后观察，面积按正数累加，积分交替相抵。"
    caption={'$'+g+'_{'+n+'}\\approx '+decimal(partial,7)+'$　极限约 '+decimal(full,7)}
    note={'公比 $'+q+'$。本段贡献约 '+precise(last)+'，极限减去当前和约 '+precise(rest)+'。'+(zoom?'为比较形状，图中第 $k$ 瓣纵向放大 $e^{(k-1)\\pi}$ 倍，数值仍按实际大小。':'按原比例画，第三瓣开始就很难分辨。切换到逐瓣放大，观察负半波是否翻转。')}
    legend={<><Key color={gold}>第 {n} 瓣</Key><Key color={muted} dash>未计入</Key></>}
    controls={<>
      <Tabs label="怎样计入每一瓣" options={['几何面积','带符号积分']} value={sign} set={change}/>
      <Tabs label="纵向比例" options={['原比例','逐瓣放大']} value={zoom} set={focus}/>
      <Slide label="计入前几瓣" value={n} min={1} max={5} set={pick} display={n+' 瓣'}/>
    </>} reset={()=>{pick(2);focus(1);change(0)}} onPoint={choose}>
    <Axes x={X(0)} y={Y(0)} left={10} right={323} top={8} bottom={176} yname="" xname=""/>
    {bases.map(i=>{
      const pts=graph(v=>f(v,i),i,i+1,66)
      return <g key={i}>
        {i<n&&<path d={region(pts)} fill={cols(i)} opacity={i===power?.31:.18}/>}
        <Stroke pts={pts} color={cols(i)} width={i===power?2.8:1.75} dash={i>=n}/>
        <text x={X(i)} y={192} textAnchor="middle">{i===0?'0':(i===1?'':i)+'π'}</text>
        {i===power&&<Point xy={at(i+.25,f(i+.25,i))} color={gold} r={3.8}/>}
      </g>
    })}
    <text x="309" y="192" textAnchor="middle">5π</text>
    <text x="307" y="14" textAnchor="end">{zoom?'每瓣同尺度比较':'按实际高度绘制'}</text>
    {sign===0&&<text x={X(2.5)} y={Y(-.086)} textAnchor="middle" fill={green}>每一瓣面积取正</text>}
  </Diagram>
}

export function Weighted(){
  const [d,move]=useState(87),[mode,choose]=useState(0)
  const phase=angle(d),logRatio=2*pi*phase+pi*pi
  const {X,Y,graph,at}=box(0,3,-1.25,1.3,25,308)
  const tone=[green,blue,green]
  return <Diagram title="把正负半波移到同一个位置" description="上、下、上三个半波中的对应点正弦绝对值相同。比较三个位置的指数权重，判断哪一段更大。"
    caption={mode?'权重比恒为 '+decimal(decay,5):'第二瓣与第一瓣的权重比约为 $10^{'+decimal(logRatio/Math.LN10,2)+'}$'}
    note={mode?'若权重改成 $e^{-x}$，相邻两段固定缩小。仍按带符号积分，第三段补不回第二段的损失。':'图中只画正弦，点的高度暂未乘权重。取相位 $t$，第二段比第一段的权重多乘 $e^{2\\pi t+\\pi^2}$。第三段也比第二段重，故 $I_3>I_1>I_2$。'}
    controls={<>
      <Slide label="段内相位" min={1} max={179} value={d} set={move} display={d+'°'}/>
      <Tabs label="选取指数权重" value={mode} set={choose} options={['原题 · 递增','变式 · 递减']}/>
    </>} reset={()=>{move(87);choose(0)}} onPoint={x=>move(bound(Math.round(((x-X(0))/(X(1)-X(0))%1)*180),1,179))}>
    <Axes x={X(0)} y={Y(0)} left={16} right={326} yname="" xname=""/>
    {tone.map((col,j)=>{
      const pts=graph(t=>Math.sin(pi*t),j,j+1,60)
      const t=j+d/180
      return <g key={j}>
        <Stroke pts={pts} color={col} fill={col}/>
        <Guideline pts={[at(t,0),at(t,Math.sin(t*pi))]} color={gold}/>
        <Point xy={at(t,Math.sin(t*pi))} color={gold}/>
        <text x={X(j+.5)} y={j%2?182:20} textAnchor="middle" fill={col}>{j%2?'−':'+'} 第 {j+1} 段</text>
      </g>
    })}
    {[0,1,2,3].map((i)=><text key={i} x={X(i)} textAnchor="middle" y={Y(0)+17} className="outlined">{['0','π','2π','3π'][i]}</text>)}
  </Diagram>
}
