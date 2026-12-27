import {useState} from 'react'
import {Axes,green,blue,gold,grid,decimal} from './Frame'
import {angle,bound,Diagram,Guideline,Key,Point,region,site,Slide,Stroke,Tabs,trace,type XY} from './Diagram'
import {mixedAt,ringSlice,shiftedAt} from './quantities'

export function Annulus(){
  const [n,set]=useState(20),[deg,turn]=useState(45),[k,pick]=useState(1)
  const u=n/10,v=angle(deg),h=[.4,.15,.02][k]
  const r=ringSlice(u,v,h)
  const o=site(49,166)
  const arc=(r:number)=>trace(80,t=>o(43*r,t*v))
  const extra=[...arc(u+h),...arc(u).reverse()]
  return <Diagram title="外半径增加一点，会多出多少积分" description="增加的细环位于扇形外沿。厚度趋于零时，增量与厚度的比值趋于偏导数。"
    caption={'$\\Delta F/\\Delta u\\approx '+decimal(r.increase/h,4)+'$'}
    note={'取 $f(z)=z$，此时 $F_u=vu^2\\approx '+decimal(r.rate,4)+'$。固定角宽，逐次减小厚度。面积元中的 $r$ 抵掉分母，外边界代入 $f(u^2)$。'}
    legend={<><Key>原来的扇环</Key><Key color={gold}>新增部分</Key></>}
    controls={<>
      <Slide label="外半径 u" value={n} min={11} max={30} display={u.toFixed(1)} set={set}/>
      <Slide label="角宽 v" min={15} max={90} step={5} value={deg} display={deg+'°'} set={turn}/>
      <Tabs label="增加的厚度" options={['Δu = 0.4','0.15','0.02']} value={k} set={pick}/>
    </>} reset={()=>{set(20);turn(45);pick(1)}}>
    <Axes x={49} y={166} yname="" bottom={184}/>
    <path d={region([...arc(u),...arc(1).reverse()])} fill={green} opacity=".2"/>
    <path d={region(extra)} fill={gold} opacity=".43"/>
    {[1,2,3].map(i=><Stroke key={i} pts={trace(64,t=>o(i*43,t*Math.PI/2))} color={grid} width={1.15} dash/>)}
    <Guideline pts={[o(0,0),o((u+h)*43,v)]}/>
    <Stroke pts={arc(1)} color={blue} width={1.6}/>
    <Stroke pts={arc(u)}/>
    <Stroke pts={arc(u+h)} color={gold} width={1.6}/>
    <Stroke pts={[o(43,v),o(u*43,v)]}/>
    <Stroke pts={[o(43,0),o(u*43,0)]}/>
    <Point xy={o(43*u,0)}/>
    <text x={91} y={188} textAnchor="end">1</text>
    <text x={50+u*43} y={188} fill={green}>u</text>
    <text x={32} y="184">O</text>
    <Guideline pts={[o((u+h/2)*43,v/2),[228,68],[263,68]]} color={gold}/>
    <text x="268" y="73" fill={gold}>Δu</text>
    <text x="239" y="123" fill={blue}>v = {deg}°</text>
  </Diagram>
}

export function Mixed({id}:{id:string}){
  const larger=id.includes('2022')
  const [mode,select]=useState(0),[deg,turn]=useState(larger?125:35),[n,set]=useState(45)
  const theta=angle(deg),{size,limit,radial,density}=mixedAt(larger,theta)
  const u=n/100
  const a=Math.sqrt(1-u*u),b=1-u
  const strip:XY[]=[[166-(larger?b:a)*130,167-u*130],[166+(larger?a:b)*130,167-u*130]]
  const o=site(166,167)
  const arc=trace(96,t=>o(130,(t+(larger?0:1))*Math.PI/2))
  const tri:XY[]=[[166,167],[166,37],[166+(larger?-130:130),167]]
  const cap=larger?'\\frac{2}{\\sin\\theta-\\cos\\theta}':'\\frac{1}{\\cos\\theta+\\sin\\theta}'
  const label=larger?'y − x = 2':'x + y = 1'
  const top=o(limit*130/size,theta)
  const caption=mode?'$x\\in['+decimal(-(larger?b:a)*size,3)+','+decimal((larger?a:b)*size,3)+']$':
    '$0\\le r\\le '+(radial?String(size):cap)+'$'
  const text=mode?'横向走过区域，每一条都从左边界到右边界。切回射线，看哪一个角度会让边界换形。':
    (deg===90?'这里正好是直边与圆弧的交点。':radial?'射线停在圆弧上，长度恒定。':'射线停在直线上，长度随角度改变。')+(larger?' 沿半径积完后，当前角度的贡献密度约为 '+decimal(density,3)+'。':' 还要保留面积元里的 $r$。')
  return <Diagram title={larger?'左边三角形，右边四分之一圆':'左边四分之一圆，右边三角形'}
    description="用横条和射线扫过同一个区域，边界在纵轴处切换。" caption={caption} note={text}
    controls={<>
      <Tabs label="剖分方式" value={mode} set={select} options={['旋转射线','平移横条']}/>
      {mode?<Slide label="横条高度 y" value={n} max={100} set={set} display={decimal(u*size)}/>:<>
        <Slide label="射线角度 θ" value={deg} max={180} display={deg+'°'} set={turn}/>
        <Tabs label="关键方向" options={['45°','90°','135°']} value={[45,90,135].indexOf(deg)} set={i=>turn(45*(i+1))}/>
      </>}
    </>}
    onPoint={(x,y)=>mode?set(Math.round(100*bound((167-y)/130,0,1))):turn(Math.round(Math.atan2(Math.max(0,167-y),x-166)*180/Math.PI))}
    reset={()=>{select(0);turn(larger?125:35);set(45)}}>
    <Axes x={166} y={167} yname="" xname=""/>
    <path d={region([[166,167],...arc])} fill={green} opacity=".17"/>
    <path d={region(tri)} fill={blue} opacity=".16"/>
    <Stroke pts={arc}/>
    <Stroke pts={tri.slice(1)} color={blue}/>
    <text x="166" y="26" textAnchor="middle" className="outlined">{'(0, '+size+')'}</text>
    <text x={larger?54:279} y="63" textAnchor="middle" fill={blue} className="outlined">{label}</text>
    {[-1,0,1].map(v=><text key={v} x={166+130*v} y="188" textAnchor="middle">{v?decimal(size*v):'O'}</text>)}
    {mode?<><Stroke pts={strip} color={gold} width={3}/>
      <Point xy={strip[0]} color={gold}/><Point xy={strip[1]} color={gold}/></>:<>
      <Stroke pts={[[166,167],top]} color={gold} width={3}/><Point xy={top} color={gold} r={5}/>
      {deg>0&&<Stroke pts={trace(60,u=>o(27,u*theta))} width={1.4} color={gold}/>}
    </>}
  </Diagram>
}

export function ShiftCircle(){
  const [deg,set]=useState(25)
  const theta=angle(deg),{r,part,split}=shiftedAt(theta)
  const o=site(123,102)
  const disk=site(201,102)
  const rg=trace(110,t=>disk(78,(2*t-1)*2*Math.PI/3))
  const inner=trace(76,t=>o(78,(1-2*t)*Math.PI/3))
  return <Diagram title="一条射线会不会穿过单位圆" description="积分域为圆心在横轴上一处的单位圆盘。与原点为心的单位圆相交，六十度是分段边界。" caption={'$r_{\\max}=2\\cos\\theta\\approx '+decimal(r,3)+'$'}
    note={split?'射线在 $r=1$ 处换号。先用 $1-r$，再用 $r-1$。若对全域先用 $1-r$，橙色区域要补两倍差值。':Math.abs(deg)===60?'两个圆正好在射线端点相交，外侧那段长度降为零。':'射线全在单位圆内，不需要改号，只用 $1-r$。'}
    legend={<><Key>偏心圆</Key><Key color={blue} dash>r = 1</Key><Key color={gold} dot>需要修正</Key></>}
    controls={<><Slide label="方向角 θ" value={deg} min={-90} max={90} set={set} display={deg+'°'}/>
    <Tabs label="临界方向" options={['−60°','0°','60°','75°']} value={[-60,0,60,75].indexOf(deg)} set={i=>set([-60,0,60,75][i])}/></>}
    onPoint={(x,y)=>set(Math.round(bound(Math.atan2(102-y,x-123)*180/Math.PI,-90,90)))} reset={()=>set(25)}>
    <Axes x={123} y={102} top={5} bottom={198}/>
    <circle cx="201" cy="102" r="78" stroke={green} strokeWidth="2" fill={green} fillOpacity=".08"/>
    <path d={region([...rg,...inner])} fill={gold} fillOpacity=".26"/>
    <circle cx="123" cy="102" r="78" fill="none" stroke={blue} strokeWidth="1.8" strokeDasharray="4 3"/>
    {[-1,1].map(s=><g key={s}><Guideline pts={[[123,102],o(98,s*Math.PI/3)]}/>
      <Point xy={o(78,s*Math.PI/3)} color={blue}/>
      <text x="179" y={s>0?18:193} textAnchor="middle" className="outlined">{s>0?'60°':'−60°'}</text></g>)}
    <text x="107" y="120">O</text>
    <text x="212" y="119" className="outlined">1</text>
    <text x="285" y="119" className="outlined">2</text>
    <Stroke pts={[[123,102],o(part*78,theta)]} color={blue} width={3.2}/>
    {split&&<><Stroke pts={[o(78,theta),o(78*r,theta)]} color={gold} width={3.2}/><Point xy={o(78,theta)} color={blue}/></>}
    <Point xy={o(78*r,theta)} color={split?gold:blue} r={4.5}/>
  </Diagram>
}

export function Rose(){
  const [deg,set]=useState(34),t=angle(deg)
  const o=site(74,160)
  const petal=(x:number)=>o(122*Math.sin(3*x),x)
  const arc=trace(90,u=>petal(u*Math.PI/3))
  const swept=t/4-Math.sin(6*t)/24
  return <Diagram title="一瓣花从半径零走回半径零" description="三叶玫瑰线的一瓣在零度与六十度之间。图中填色部分是射线已经扫过的面积。"
    caption={'$S(\\theta)\\approx '+decimal(swept,4)+'$'}
    note={'当前半径 $r\\approx '+decimal(Math.sin(3*t),3)+'$。三十度时半径达到一。到六十度为止，刚好扫完一瓣，面积为 $\\pi/12$。'}
    controls={<><Slide max={60} label="方向角 θ" set={set} value={deg} display={deg+'°'}/>
      <Tabs label="扫过的角度" options={['起点','最大半径','完整一瓣']} value={[0,30,60].indexOf(deg)} set={i=>set(i*30)}/></>} reset={()=>set(34)}>
    <Axes x={74} y={160}/>
    <path d={region([[74,160],...trace(128,u=>o(122,u*Math.PI/3))])} stroke={blue} strokeDasharray="4 4" fill={blue} fillOpacity=".05"/>
    <path d={region(trace(128,u=>petal(u*t)))} fill={green} fillOpacity=".32"/>
    <Stroke pts={arc}/>
    <Stroke pts={[o(0,0),petal(t)]} color={gold} width={2.8}/>
    <Point xy={petal(t)} color={gold}/>
    <text x="60" y="179">O</text><text x="132" y="44" fill={blue}>60°</text><text x="196" y="179">1</text>
    <text x="222" y="95" fill={green}>r = sin(3θ)</text>
  </Diagram>
}

export function Corner(){
  const [k,set]=useState(70)
  const y=k/100,x=Math.sqrt(1-y*y),d=Math.sqrt(1+y*y)
  const at=(x:number,y:number):XY=>[101+81*x,100-81*y]
  const arc=trace(96,u=>at(Math.cos(Math.PI/2*u),Math.sin(Math.PI/2*u)))
  return <Diagram title="横条两端到原点的距离" description="半圆外、长方形内的两块角落。左端在单位圆上，右端在直线 x=1 上。"
    caption={'$\\sqrt{1+y^2}-1\\approx '+decimal(d-1,4)+'$'}
    note="内层被积函数正是距离对横坐标的偏导。绿色半径固定为一，蓝色线段长度随高度变化。上下对称可只积一半。"
    controls={<Slide min={-100} max={100} label="横条高度 y" value={k} display={decimal(y)} set={set}/>}
    reset={()=>set(70)}>
    <Axes x={101} y={100} top={4} bottom={197} yname="" xname=""/>
    <text x={82} y={116}>O</text>
    {[-1,1].map(i=><g key={i} transform={i===1?'':'translate(0 200) scale(1 -1)'}>
      <path d={region([...arc,at(1,1)])} stroke={blue} strokeWidth={1.45} fill={blue} fillOpacity=".2"/>
      <Stroke pts={arc}/>
    </g>)}
    <Stroke pts={[at(0,0),at(1,y)]} color={blue}/>
    <Stroke pts={[at(0,0),at(x,y)]}/>
    <Stroke pts={[at(x,y),at(1,y)]} color={gold} width={3}/>
    <Point xy={at(x,y)}/><Point xy={at(1,y)} color={blue}/>
    <text x={201} y={at(1,y)[1]+4} className="outlined" fill={gold}>y = {decimal(y)}</text>
    <text x={74} y={23}>1</text><text x={70} y={184}>−1</text>
    <text x={201} y={y<0?24:184} fill={blue}>x = 1</text>
  </Diagram>
}
