import {useState} from 'react'
import {Axes,blue,decimal,gold,green,grid,muted} from './Frame'
import {Diagram,Guideline,Key,Point,Slide,Stroke,Tabs,box,bound,region,trace,type XY} from './Diagram'
import {arcSplit,logSlice,raceAt,raceLegs,splitAreas} from './quantities'

export function Race(){
  const [s,set]=useState(15)
  const {gap,change}=raceAt(s)
  const a=box(0,30,0,5,28,308,12,123)
  const b=box(0,30,0,20,28,308,149,201)
  const times=[0,10,25,30]
  const atNode=times.includes(s)
  return <Diagram title="速度相同的时候，距离还差多少" description="实线为甲的速度，虚线为乙的速度。下方曲线为两人的位置差，二十五秒时回到零。"
    height={224} caption={'$d('+s+')'+(atNode?'=':'\\approx ')+decimal(gap,2)+'\\,\\mathrm{m}$'}
    note={(s===0?'甲开始时领先十米。':s===10?'两人速度相等，此刻甲领先二十米。':s===25?'第二块刚好抵掉先前的二十米。两人在这一瞬间相遇。':s===30?'第三块面积为三，甲又领先三米。':change>0?'甲更快。实线在上方，距离差增加。':'乙更快。虚线在上方，距离差减小。')+' 按题中面积重绘，区间内部数值仅作示意。'}
    legend={<><Key>甲的速度</Key><Key color={blue} dash>乙的速度</Key><Key color={gold}>甲领先的距离</Key></>}
    controls={<><Slide label="时间 t" max={30} step={.5} value={s} display={s+' 秒'} set={set}/>
      <Tabs label="查看分界时刻" options={times.map(i=>i+' 秒')} value={times.indexOf(s)} set={i=>set(times[i])}/></>}
    reset={()=>set(15)} onPoint={x=>set(Math.round(bound((x-a.left)/280,0,1)*60)/2)}>
    <Axes x={28} y={123} left={18} bottom={127} xname="" yname="v"/>
    <Axes x={28} y={201} left={18} bottom={207} top={142} xname="t" yname=""/>
    <text x="18" y="153" fill={gold} textAnchor="end">20</text>
    <text x="18" y="203" fill={gold} textAnchor="end">0</text>
    {[10,25].map(i=><Guideline key={i} pts={[a.at(i,4.5),b.at(i,0)]}/>)}
    <Guideline pts={[b.at(0,10),b.at(30,10)]}/>
    {raceLegs.map(l=>{
      const lens=(end:number)=>region([...a.graph(t=>raceAt(t).v1,l.a,end,60),...a.graph(t=>raceAt(t).v2,end,l.a,60)])
      const color=l.delta>0?green:blue
      return <g key={l.a}>
        <path d={lens(l.b)} fill={color} opacity={.09}/>
        {s>l.a&&<path d={lens(Math.min(l.b,s))} fill={color} opacity={.25}/>}
        <text x={a.X((l.a+l.b)/2)} y={l.delta<0?29:108} fill={color} textAnchor="middle">{l.delta>0?'+':'−'}{Math.abs(l.delta)}</text>
      </g>
    })}
    <Stroke pts={a.graph(t=>raceAt(t).v1,0,30,180)}/>
    <Stroke pts={a.graph(t=>raceAt(t).v2,0,30,180)} color={blue} dash/>
    <Stroke pts={b.graph(t=>raceAt(t).gap,0,30,180)} color={muted} width={1.5}/>
    <Stroke pts={b.graph(t=>raceAt(t).gap,0,s)} color={gold}/>
    <path d={'M'+a.X(s)+' 14V201'} stroke={gold} strokeWidth="1.25"/>
    <Point xy={a.at(s,raceAt(s).v1)}/><Point xy={a.at(s,raceAt(s).v2)} color={blue} r={3}/>
    <Point xy={b.at(s,gap)} color={gold}/>
    {times.map(i=><text key={i} x={a.X(i)} y={219} textAnchor="middle">{i}</text>)}
  </Diagram>
}

export function SplitArea({id}:{id:string}){
  const start=id.endsWith('-15')?0:1
  const [mode,select]=useState(start)
  const [s,set]=useState(65)
  const sine=mode===0
  const {b,f,h,t,left,right,total}=splitAreas(sine,s/100)
  const m=box(0,b,0,1,36,300,32,172)
  const bottom=m.graph(f,0,t,68),top=m.graph(f,t,b,68)
  const label=sine?(s%50===0?['0','π/4','π/2'][s/50]:decimal(t,3)):decimal(t,2)
  return <Diagram title="移动水平线，比较两块面积的和" description="横线左侧用矩形减去曲线下方，右侧用曲线下方减去矩形。"
    caption={'$S_1+S_2\\approx '+decimal(total,4)+'$'}
    note={(s===50?'左右宽度相同，总面积最小。':s<50?'右边更宽，抬高水平线会让右侧减少得更多。':'左边更宽，抬高水平线会让左侧增加得更多。')+' 换一条曲线，比较两端哪边更大。'}
    legend={<><Key color={blue} dot>左侧 {decimal(left,4)}</Key><Key color={gold} dot>右侧 {decimal(right,4)}</Key></>}
    controls={<>
      <Tabs label="选择曲线" options={['正弦弧','抛物线']} value={mode} set={select}/>
      <Slide label="交点横坐标 t" value={s} max={100} set={set} display={label}/>
      <Tabs label="比较关键位置" options={['左端','中点','右端']} value={[0,50,100].indexOf(s)} set={i=>set(i*50)}/>
    </>} onPoint={x=>set(Math.round(bound((x-36)/264,0,1)*100))} reset={()=>{set(65);select(start)}}>
    <Axes x={36} y={172} yname="" bottom={185}/>
    <text x={16} y={36}>1</text><text x={36} y={193} textAnchor="middle">0</text>
    <text x={300} y={193} textAnchor="middle">{sine?'π/2':'1'}</text>
    <text x={52} y={20} className="outlined" fill={green}>{sine?'y = sin x':'y = x²'}</text>
    <path d={region([m.at(0,h),...bottom])} fill={blue} fillOpacity=".31"/>
    <path d={region([m.at(b,h),...top])} fill={gold} fillOpacity=".32"/>
    <Guideline pts={[m.at(b,1),m.at(b,0)]}/>
    <Guideline pts={[m.at(t,h),m.at(t,0)]}/>
    <Stroke pts={m.graph(f)}/>
    <Stroke pts={[m.at(0,h),m.at(b,h)]} color={gold} width={1.7}/>
    <Point xy={m.at(t,h)} r={5} color={gold}/>
    {s>7&&s<91&&<text x={m.X(t)} y="193" textAnchor="middle" fill={gold}>t</text>}
    {s>37&&<text x={m.X(t*.19)} y={m.Y((h+f(t*.19))/2)+4} textAnchor="middle" className="outlined" fill={blue}>S₁</text>}
    {s<59&&<text x={m.X(b*.92)} y={m.Y((h+f(b*.92))/2)+4} textAnchor="middle" className="outlined" fill={gold}>S₂</text>}
  </Diagram>
}

export function PartsAreas(){
  const [n,set]=useState(8)
  const [mode,choose]=useState(2)
  const k=n/10
  const {f,box:all,below,above,chord}=arcSplit(k)
  const m=box(0,1,0,3,48,282,36,171)
  const [o,a,b,c,d]=[m.at(0,0),m.at(1,3),m.at(1,0),m.at(0,3),m.at(0,1)]
  const curve=m.graph(f)
  const fills=[[o,b,a,c],[o,...curve,b],[c,...curve],curve]
  const value=[all,below,above,chord][mode]
  const colors=[blue,blue,green,gold]
  return <Diagram title="分部积分到底减去了哪一块" description="固定端点 A 和 D，改变弧 AD 的弯曲程度，比较矩形、弧下区域、弧上区域和弦弧之间的面积。"
    caption={'$'+['af(a)','\\int_0^af(x)\\,dx',"\\int_0^axf'(x)\\,dx",'S_{\\text{弦弧间}}'][mode]+'\\approx '+decimal(value,3)+'$'}
    note={['边界项给出横轴到顶边的整个矩形。','从矩形中去掉这一块，上边界要沿弧走。','余下的是弧上方的曲边三角形。将弧拉直，看看这块面积如何变化。','弦只是辅助线。把弧拉直，这块会消失，题目中的积分仍然大于零。'][mode]+' 示意取 $a=1,f(0)=1,f(1)=3$。'}
    controls={<>
      <Tabs label="比较各区域" options={['矩形','弧的下方','弧的上方','弦弧之间']} value={mode} set={choose}/>
      <Slide label="弧的弯曲程度" max={10} set={set} value={n} display={n?decimal(k):'直线'}/>
    </>} reset={()=>{set(8);choose(2)}}>
    <Axes x={48} y={171} bottom={184}/>
    <path d={region(fills[mode])} fill={colors[mode]} fillOpacity=".29"/>
    <Stroke pts={[c,a,b]} width={1.5} color={muted}/>
    <Stroke pts={[d,a]} color={gold} width={1.65} dash/>
    <Stroke pts={curve}/>
    <text x="32" y="190">O</text><text x="286" y="28">A</text><text x="278" y="190">B</text><text x="30" y="40">C</text><text x="30" y="130">D</text>
    <Point xy={a}/><Point xy={d}/>
  </Diagram>
}

export function LogTangent(){
  const [n,set]=useState(36)
  const [view,show]=useState(2)
  const {x,a,outer,inner,ring}=logSlice(n/100)
  const m=box(0,a,0,2,19,211,35,169)
  const f=Math.log
  return <Diagram title="先用切线找 A，再用弦围出区域" description="切线通过纵轴上的点与 A，弦通过横轴上的 B 与 A。转动竖条得到外实内空的圆环。"
    caption={view===0?'$y=1+x/e^2$':view===1?'$l(x)=2(x-1)/(e^2-1)$':'$S(x)\\approx '+decimal(ring,3)+'$'}
    note={view===0?'蓝色虚线从纵轴上的点出发，在 A 处与对数曲线相切。它只帮助确定 A 的位置。':view===1?'橙线才是弦 AB。绿色曲线减去橙线，得到竖条的高。':'右侧是这条竖条绕横轴转一周的截面。外半径约 '+decimal(outer,3)+'，内半径约 '+decimal(inner,3)+'。截面积用两圆面积相减。'}
    controls={<><Tabs label="查看作图步骤" options={['找切点','连弦','看截面']} value={view} set={show}/>
      {view===2&&<Slide label="竖条位置 x" value={n} max={100} set={set} display={n===100?'e²':decimal(x,3)}/>}</>}
    legend={<><Key>对数曲线</Key><Key color={blue} dash>切线</Key>{view>0&&<Key color={gold}>弦 AB</Key>}</>}
    onPoint={view===2?(u=>set(Math.round(bound((u-m.X(1))/(211-m.X(1)),0,1)*100))):undefined}
    reset={()=>{set(36);show(2)}}>
    <Axes x={19} y={169} left={5} right={230} bottom={185} yname="" xname=""/>
    <Stroke pts={[m.at(0,1),m.at(a,2)]} color={blue} dash width={1.7}/>
    <Point xy={m.at(0,1)} color={blue}/>
    <text x="26" y="94" fill={blue} className="outlined">(0, 1)</text>
    {view>0&&<><path d={region(m.graph(f,1,a))} fill={green} fillOpacity=".2"/>
      <Stroke pts={[m.at(1,0),m.at(a,2)]} color={gold}/></>}
    <Stroke pts={m.graph(f,.8,a)}/>
    <Point xy={m.at(1,0)}/><Point xy={m.at(a,2)}/>
    <text x={m.X(1)+10} y="193" textAnchor="middle">B</text><text x={m.X(a)} y="24" textAnchor="middle">A</text>
    {view===2&&<>
      <Guideline pts={[m.at(x,0),m.at(x,inner)]}/>
      <Stroke pts={[m.at(x,inner),m.at(x,outer)]} color={blue} width={4.2}/>
      <Point xy={m.at(x,inner)} color={gold}/><Point xy={m.at(x,outer)}/>
      <circle cx={278} cy={100} r={outer*22} fill={green} fillOpacity=".27" stroke={green} strokeWidth={2}/>
      <circle cx={278} cy={100} r={inner*22} fill="var(--plot-bg)" stroke={gold} strokeWidth={1.8}/>
      <path d="M272 100h12M278 94v12" stroke={muted}/>
      <text x={278} y="168" textAnchor="middle">截面</text>
    </>}
    {view<2&&<text x="263" y="92" fill={view===0?blue:gold} textAnchor="middle">{view===0?'切线在上':'弦在下'}</text>}
    <Guideline pts={[m.at(a,2),m.at(a,0)]}/>
    <text x="211" y="190" textAnchor="middle">e²</text>
  </Diagram>
}

export function ParabolaStrip(){
  const [n,set]=useState(600),a=n/1000
  const intercept=(1+a*a)/(2*a)
  const right=Math.max(1.4,intercept)
  const f=(x:number)=>1-x*x
  const m=box(0,right,0,2,38,304,22,176)
  const triangle:XY[]=[m.at(0,1+a*a),m.at(intercept,0)]
  const area=(1+a*a)**2/(4*a)-2/3
  return <Diagram title="截距在动，曲线下的面积不动" description="用切线和坐标轴组成大三角形，其中蓝色区域的面积始终为三分之二。"
    caption={'$S\\approx '+decimal(area,5)+'$'}
    note="切线高于曲线。移动切点时，右侧超出横坐标一的那段也要计入。两端只取靠近边界的示意位置。"
    legend={<><Key color={blue} dot>固定部分</Key><Key color={gold} dot>两块余量</Key></>}
    controls={<><Slide min={50} max={990} value={n} label="切点横坐标 a" set={set} display={decimal(a,3)}/>
      <Tabs label="接近最小面积" value={[300,577,900].indexOf(n)} set={i=>set([300,577,900][i])} options={['0.30','约 1/√3','0.90']}/></>} reset={()=>set(600)}>
    <Axes x={38} y={176} yname="" bottom={184}/>
    <path d={region([m.at(0,0),...triangle])} fill={gold} fillOpacity=".35"/>
    <path d={region([m.at(0,0),...m.graph(f,0,1)])} fill="var(--plot-bg)"/>
    <path d={region([m.at(0,0),...m.graph(f,0,1)])} fill={blue} fillOpacity=".28"/>
    <Stroke pts={triangle} color={gold}/>
    <Stroke pts={m.graph(f,0,1)}/>
    <Guideline pts={[m.at(a,0),m.at(a,f(a))]}/>
    <Point xy={m.at(a,f(a))} color={gold}/>
    <Point xy={m.at(intercept,0)} color={gold}/>
    <text x={m.X(1)} y="194" textAnchor="middle">1</text>
    <text x="20" y={m.Y(1)+4}>1</text>
    <text x="142" y="36" fill={gold} className="outlined">横截距 {decimal(intercept,3)}</text>
  </Diagram>
}

export function SharedTangent({id}:{id:string}){
  const start=id.endsWith('-15')?1:0
  const [mode,select]=useState(start),[n,set]=useState(200)
  const a=Math.E**2,x=n/100
  const f=(u:number)=>Math.sqrt(u)/Math.E,g=(u:number)=>u>1?Math.log(u)/2:0
  const m=box(0,a,0,1,29,294,36,172)
  const lower=[m.at(1,0),...m.graph(g,1,a)]
  const upper=trace(110,u=>m.at(a*u*u,u))
  const quantity=mode?Math.PI*(f(x)**2-g(x)**2):f(x)-g(x)
  return <Diagram title="同一个切点，两种累加方式" description="根号曲线始终在上，从一开始，下边界由横轴变为对数曲线。"
    caption={(mode?'截面积':'条带高')+' $\\approx '+decimal(quantity,4)+'$'}
    note={(x<=1?'当前下边界在横轴上，内半径为零。':'下边界变成对数曲线，旋转时有空腔。')+(mode?' 取两半径的平方差，再乘以圆周率。':' 直接用上边界减去下边界。')}
    legend={<><Key>根号曲线</Key><Key color={blue}>下边界</Key></>}
    controls={<><Tabs label="计算对象" options={['平面面积','旋转体体积']} set={select} value={mode}/>
      <Slide label="横坐标 x" value={n} max={738} display={decimal(x)} set={set}/></>}
    reset={()=>{select(start);set(200)}} onPoint={u=>set(Math.round(bound((u-29)/265*a*100,0,738)))}>
    <Axes x={29} y={172} bottom={179} xname="" yname=""/>
    <path d={region([...upper,...lower.reverse()])} fill={green} opacity=".19"/>
    <Stroke pts={upper}/>
    <Stroke pts={[m.at(0,0),...m.graph(g,1,a)]} color={blue}/>
    <Guideline pts={[m.at(x,0),m.at(x,g(x))]}/>
    <Stroke pts={[m.at(x,g(x)),m.at(x,f(x))]} color={gold} width={4}/>
    <Point xy={m.at(a,1)}/>
    <text x="308" y="22" textAnchor="end">(e², 1)</text>
    <text x={m.X(1)} y="193" textAnchor="middle">1</text>
    <text x={m.X(a)} y="193" textAnchor="middle">e²</text>
    <path d={'M'+m.X(1)+' 172V166'} stroke={grid}/>
  </Diagram>
}

export function Reflection(){
  const [n,set]=useState(50),[j,move]=useState(20)
  const x=n/100,lo=x*x,hi=Math.sqrt(x),y=lo+(hi-lo)*j/100
  const a=box(0,1,0,1,83,236,25,178)
  const p=a.at(x,y),q=a.at(y,x)
  const d=x-y
  return <Diagram title="把点与镜像配成一对" description="两条抛物线关于对角线对称，两个镜像点的横纵坐标互换，差值相反。"
    caption={'$x-y='+decimal(d,4)+'$　$y-x='+decimal(-d,4)+'$'}
    note={'橙点与蓝点处的函数值约为 '+decimal((1+d)**2,4)+' 和 '+decimal((1-d)**2,4)+'。平均值为 $1+(x-y)^2\\approx '+decimal(1+d*d,5)+'$。一次项抵消，平方项保留。'}
    legend={<><Key color={gold} dot>原位置 (x, y)</Key><Key color={blue} dot>镜像 (y, x)</Key></>}
    controls={<><Slide label="横坐标 x" max={100} set={set} value={n} display={decimal(x)}/>
      <Slide label="竖条内的位置" value={j} set={move} max={100} display={j+'%'}/>
      <Tabs value={[0,50,100].indexOf(j)} set={i=>move(50*i)} label="选择竖条位置" options={['下边界','条中点','上边界']}/></>}
    onPoint={(u,v)=>{
      const z=Math.round(100*bound((u-83)/153,0,1))/100,low=z*z,h=Math.sqrt(z)-low
      set(Math.round(z*100));if(h>0)move(Math.round(100*bound(((178-v)/153-low)/h,0,1)))
    }} reset={()=>{set(50);move(20)}}>
    <Axes x={83} y={178} left={59} right={279} top={7} bottom={196}/>
    <path d={region([...trace(96,t=>a.at(t,t*t)),...trace(96,t=>a.at((1-t)**2,1-t))])} fill={green} opacity=".14"/>
    <Stroke pts={trace(92,t=>a.at(t,t*t))}/><Stroke pts={trace(92,t=>a.at(t*t,t))}/>
    <Guideline pts={[a.at(0,0),a.at(1.085,1.085)]}/>
    <Guideline color={gold} pts={[a.at(x,lo),a.at(x,hi)]}/>
    <Stroke pts={[p,q]} width={1.5} color={blue}/>
    <Point xy={p} color={gold} r={5}/><Point xy={q} color={blue} r={3.4}/>
    <text x="254" y="18">y = x</text>
    <text x="63" y="65" fill={green}>x = y²</text>
    <text x="222" y="139" fill={green}>y = x²</text>
    <text x="72" y="190">0</text>
    <text x="235" y="197">1</text><text x="68" y="29">1</text>
  </Diagram>
}
