import {useState} from 'react'
import {Axes,blue,decimal,gold,green,muted} from './Frame'
import {angle,bound,box,Diagram,Guideline,Key,mix,Point,region,site,Slide,Stroke,Tabs,trace} from './Diagram'
import {crossbar,lensRay,type LensWeight,type Slice} from './compareValues'

const pi=Math.PI
const weights:LensWeight[]=['unit','linear','square','angular']
const formula=['1','x','(x-y)^2','(xy/r^2)^3']
export function Lens({id}:{id:string}){
  const R=id.includes('2025')?2:1
  const initial=id.includes('2025')?2:id.includes('2027')?3:0
  const [deg,aim]=useState(30),[mode,select]=useState(initial)
  const o=site(88,175),a=angle(deg),k=76/R
  const {limit,onX,onY,first,second,full}=lensRay(R,a,weights[mode])
  const border=(x:boolean)=>trace(100,v=>{
    const theta=v*pi/2
    return o(152*(x?Math.cos(theta):Math.sin(theta)),theta)
  })
  const half=(second:boolean)=>trace(64,v=>{
    const theta=(v+(second?1:0))*pi/4
    return o(152*Math.min(Math.sin(theta),Math.cos(theta)),theta)
  })
  const end=o(k*limit,a)
  const source=deg<45?'正弦界较短':deg===45?'射线经过两圆交点':'余弦界较短'
  return <Diagram title="射线走到哪儿要停" description="两块圆盘的交集分成浅绿和蓝色两半。橙色实线表示落在两个圆内的半径段，虚线表示只在其中一个圆内的部分。"
    caption={'$r_{\\max}='+decimal(limit,3)+'$　'+source}
    note={'取 $f='+formula[mode]+'$。对角线下方的积分约为 '+decimal(first,4)+'，上方约为 '+decimal(second,4)+'。'+(mode===1?'下半边的 $x$ 权重更大，若直接加倍就会算多。':'交换横纵坐标，函数值不变。下半边加倍就得到全域积分，约为 '+decimal(full,4)+'。')}
    reset={()=>{aim(30);select(initial)}}
    onPoint={(x,y)=>aim(bound(Math.round(Math.atan2(175-y,x-88)*180/pi),0,90))}
    controls={<>
      <Slide label="射线角度" max={90} value={deg} display={deg+'°'} set={aim}/>
      <Tabs label="射线预设" value={[20,45,70].indexOf(deg)} options={['20°','交点 45°','70°']} set={i=>aim([20,45,70][i])}/>
      <Tabs label="换一个被积函数" value={mode} set={select} options={['常数 1','x','(x−y)²','(xy/r²)³']}/>
    </>}
    legend={<><Key color={gold}>交集中的射线</Key><Key color={muted} dash>交集之外</Key></>}>
    <Axes x={88} y={175} left={66} right={272} top={7} bottom={188} yname=""/>
    <path d={region([o(0,0),...half(false)])} fill={green} opacity=".26"/>
    <path d={region([o(0,0),...half(true)])} fill={blue} opacity=".22"/>
    <Stroke pts={border(false)} color={green} width={2}/>
    <Stroke pts={border(true)} color={blue} width={2}/>
    <Guideline pts={[o(0,0),o(144,pi/4)]}/>
    <Guideline pts={[end,o(k*Math.max(onX,onY),a)]}/>
    <Point xy={o(k*Math.max(onX,onY),a)} open color={muted}/>
    <Stroke pts={[o(0,0),end]} color={gold} width={3.5}/>
    <Point xy={end} color={gold} r={4.8}/>
    <text x="71" y="191">O</text>
    <text x="76" y="16" textAnchor="end" fill={green}>{2*R} sin θ</text>
    <text x="248" y="143" fill={blue}>{2*R} cos θ</text>
    <text x="200" y="66">y = x</text>
    <text x="240" y="195" textAnchor="middle">{2*R}</text>
  </Diagram>
}

const sineValue=(x:number)=>Math.sin(x)
export function Horizontal({id}:{id:string}){
  const initial=id.includes('2025')?2:id.includes('2007')?1:0
  const [index,pick]=useState(initial),[v,drag]=useState(60)
  const mode:Slice=index===2?'parabola':index===1?'other-sine':'sine'
  const curved=index===2,low=index===0?.5:0,high=curved?4:1
  const x0=curved?-2.3:0,x1=curved?2.3:pi+.08
  const {X,Y,graph,at}=box(x0,x1,0,high*1.08,40,299,14,168)
  const a=curved?-2:index===1?pi/2:pi/6,b=curved?2:index===1?pi:pi/2
  const x=mix(a,b,v/100)
  const y=mix(low,high,v/100)
  const edges=crossbar(mode,y)
  const arc=graph(curved?t=>4-t*t:sineValue,a,b)
  const [horizontal,switchCut]=useState(1)
  const bars=horizontal?edges.map(([l,r])=>[at(l,y),at(r,y)]):[[at(x,curved?4-x*x:Math.sin(x)),at(x,high)]]
  const ranges=edges.map(([l,r])=>'['+decimal(l,2)+', '+decimal(r,2)+']').join(' 和 ')
  const solved=curved?'$|x|\\ge\\sqrt{4-y}$':index===0?'$x\\le\\arcsin y$':'$x\\ge\\pi-\\arcsin y$'
  return <Diagram title="换序前，先拖动一条横线" description="绿色曲线与上边界之间着色，滑动高亮线段查看同一片区域的横切与竖切。横向截线可能分裂为两段。"
    caption={horizontal?'$y='+decimal(y,2)+'$　对应 '+solved:'$x='+decimal(x,2)+'$　从曲线积到上沿'}
    note={horizontal?'横坐标约取 '+ranges+'。'+(curved?'在内部高度，横线穿过左右两块，中间的一段在区域外。':index===1?'曲线在第二象限递减，左端要选正弦方程的第二支。':'曲线在这一段递增，右端就在第一象限。'):'先沿竖线读取题给内限，再切到横向。阴影的范围始终不变，只有扫描方向改变。'}
    reset={()=>{pick(initial);drag(60);switchCut(1)}}
    onPoint={(u,w)=>drag(bound(Math.round(100*(horizontal?(Y(low)-w)/(Y(low)-Y(high)):(u-X(a))/(X(b)-X(a)))),0,100))}
    controls={<>
      <Tabs label="切片方向" value={horizontal} options={['竖切 · 原次序','横切 · 换序后']} set={switchCut}/>
      <Slide label={horizontal?'横线高度':'竖线位置'} value={v} max={100} set={drag} display={(horizontal?'y = ':'x = ')+decimal(horizontal?y:x,2)}/>
      <Tabs label="换一条边界" value={index} options={['递增正弦','递减正弦','抛物线']} set={pick}/>
    </>}>
    <Axes x={X(0)} left={curved?25:15} right={318} y={Y(0)} yname="" bottom={182} top={9}/>
    {!curved&&<Stroke pts={graph(sineValue,0,pi)} color={muted} dash width={1.1}/>}
    <path d={region([...arc,at(b,high),at(a,high)])} fill={green} opacity=".2"/>
    <Stroke pts={arc}/>
    <Stroke pts={[arc[0],at(a,high),at(b,high),arc.at(-1)!]} width={1.6}/>
    <Guideline pts={horizontal?[at(x0,y),at(x1,y)]:[at(x,0),at(x,high)]} color={blue}/>
    {bars.map((p,i)=><g key={i}><Stroke pts={p} color={gold} width={3.8}/>{p.map((v,j)=><Point key={j} color={gold} xy={v} r={3.9}/>)}</g>)}
    <text x={X(0)-9} y={Y(high)-(curved?6:-4)} textAnchor="end" className="outlined">{high}</text>
    <text x={X(0)} y="190" textAnchor="middle">0</text>
    {(curved?[-2,2]:[pi/6,pi/2,pi]).map((v,i)=><text key={i} x={X(v)} y="190" textAnchor="middle">{curved?decimal(v):['π/6','π/2','π'][i]}</text>)}
  </Diagram>
}
