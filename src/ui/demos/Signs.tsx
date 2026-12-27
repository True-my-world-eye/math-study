import {useState} from 'react'
import {blue,decimal,gold,green,muted} from './Frame'
import {bound,box,Cut,Diagram,Guideline,Key,mix,Point,region,Slide,Stroke,Tabs,type XY} from './Diagram'
import {accumulated,stepped,semis} from './compareValues'

type Ruler={
  axis:string
  labels:string[]
  segments:string[]
  sign:number[]
  slope?:number[]
  points:number[]
  clues:string[]
  second?:string[]
}
// Only order, signs and turning positions are used in these problems.
// Each entry is one interval between two candidate abscissae.
export const signCharts:Record<string,Ruler>={
  '2001':{
    axis:'f',labels:['分支间隔','右侧峰顶','右侧谷底'],
    segments:['M25 127Q81 115 91 17','M99 144Q121 60 165 60','M165 60C188 60 204 100 237 100','M237 100Q292 100 309 21'],
    sign:[1,1,-1,1],points:[25,95,165,237,309],
    clues:['左支有一段在轴下却全程递增。中间断开处不属于两支，不能把它算作极值点。','斜率从正变负，$f$ 先增后减。导函数在这个位置应从轴上方穿到下方。','右支斜率由负转正。选项中的导数图要穿过横轴两次，不能只是碰到一次。']
  },
  '2003':{
    axis:'f′',labels:['左侧第一根','左侧第二根','原点','右侧根'],
    segments:['M24 20Q55 56 80 80','M80 80Q109 151 138 80','M138 80Q168 43 190 14','M198 144Q212 105 251 80','M251 80Q281 53 310 42'],
    points:[24,80,138,194,251,310],sign:[1,-1,1,-1,1],
    clues:['导数从正变负，函数先增后减，得到一个极大值点。','导数从负变正，函数先减后增，得到一个极小值点。','这里导数图断开，左侧为正，右侧为负。题设保证 $f$ 在原点连续，仍然有极大值。','导数由负转正。这是第二个极小值点，与原点处的极大值不同。']
  },
  '2015':{
    axis:'f″',labels:['左侧触轴','原点','右侧过轴'],
    segments:['M25 24Q55 80 96 80','M96 80Q141 80 162 16','M174 140Q199 93 239 80','M239 80Q260 66 309 31'],
    points:[25,96,168,239,309],sign:[1,1,-1,1],
    clues:['左侧谷底的二阶导为零，但左右仍为正。弯曲方向没有换，不计作拐点。','图在这里断开。$f$ 连续，而二阶导从左正变成右负，凹凸改变一次。','二阶导从负变正，图线确实穿过横轴。加上原点，得到两个拐点。']
  },
  '2016':{
    axis:'f′',labels:['过轴①','虚线','过轴②','峰顶','触轴'],
    segments:['M23 17Q52 22 70 80','M70 80Q103 122 113 144','M121 144Q135 104 164 80',
      'M164 80Q187 25 212 25','M212 25C236 25 239 80 260 80','M260 80Q288 80 310 40'],
    points:[23,70,117,164,212,260,310],sign:[1,-1,-1,1,1,1],slope:[-1,-1,1,1,-1,1],
    clues:['由正到负，$f$ 在这一点取得极大值。','虚线处 $f$ 连续，导数图左右都在轴下，原函数两边都在下降，没有极值。','由负到正，$f$ 在这里取极小值。','导数到达一个峰顶，但左右都为正，所以原函数继续增长。','谷底恰好接触横轴，导数没有变号。原函数有水平切线，却没有极值。'],
    second:['导数在过轴前后都递减。原函数在这里有极值，却没有拐点。','导数图左降右升。题给 $f$ 连续，这里的凹凸改变，计作第一个拐点。','导数在这里从负变正，但仍然一路上升。凹凸没有变化。','导数从升变降，在这一点前后原函数的凹凸改变。','导数从降到升，虽然它没穿过横轴，原函数仍有拐点。']
  }
}

export function SignWalk({id}:{id:string}){
  const year=id.slice(3,7),chart=signCharts[year],isSlope=year==='2001'
  const [focus,set]=useState(0),[view,choose]=useState(0)
  const key=chart.slope&&view?chart.slope:chart.sign
  const x=chart.points[focus+1]
  const switches=key.slice(1).filter((v,i)=>v!==key[i]).length
  const reason=chart.second&&view?chart.second:chart.clues
  const positive=(v:number)=>v>0
  const change=key[focus]!==key[focus+1]
  const heads=isSlope?'看原图升降，读出导数正负':year==='2015'?'看二阶导数在哪儿变号':view?'看导数升降，判断拐点':'看导数正负，判断极值'
  const symbol=(v:number)=>isSlope||view?positive(v)?'↗':'↘':positive(v)?'+':'−'
  const countLabel=isSlope?'右支斜率变号 ':year==='2015'||view?'拐点 ':'极值点 '
  return <Diagram title={heads} description={'示意图只保留原题曲线的分段和变化方向，不表示精确横坐标。'+reason[focus]}
    caption={chart.labels[focus]+'　'+(change?'两侧不同':'两侧相同')+'　·　'+countLabel+switches+' 处'}
    note={reason[focus]+' 上图只标相对位置，点按其他分界，比较两侧的变化。'}
    legend={<><Key color={green}>{isSlope||view?chart.axis+' 递增':chart.axis+' 为正'}</Key><Key color={blue}>{isSlope||view?chart.axis+' 递减':chart.axis+' 为负'}</Key></>}
    controls={<>
      {chart.slope&&<Tabs label="读图目标" options={['找极值点','找拐点']} value={view} set={choose}/>}
      <Tabs label="观察分界" options={chart.labels} value={focus} set={set}/>
    </>}
    onPoint={a=>set(chart.labels.map((_,i)=>i).sort((i,j)=>Math.abs(chart.points[i+1]-a)-Math.abs(chart.points[j+1]-a))[0])}
    reset={()=>{set(0);choose(0)}}>
    <rect x={chart.points[focus]} y={10} width={chart.points[focus+2]-chart.points[focus]} height={142} rx={5} fill={gold} opacity=".068"/>
    <path d="M12 80H324l-5 -3m5 3l-5 3" stroke={muted} fill="none"/>
    <text x={321} y={71} textAnchor="end">x</text>
    <text x={15} y={18} textAnchor="middle">{chart.axis}</text>
    {chart.labels.map((_,j)=><path key={j} stroke={j===focus?gold:muted} opacity={j===focus?1:.55} d={'M'+chart.points[j+1]+' 10V186'} strokeDasharray="4 4" strokeWidth={j===focus?2:1}/>)}
    {chart.segments.map((path,i)=>{
      const color=positive(key[i])?green:blue
      const l=chart.points[i],r=chart.points[i+1]
      return <g key={i}>
        <path d={path} fill="none" stroke={color} strokeWidth={i===focus||i===focus+1?3:2} strokeLinecap="round"/>
        <rect x={l+2} y={158} width={r-l-4} height={25} rx={4} fill={color} opacity=".14"/>
        <text x={(l+r)/2} y={176} fontSize="18" textAnchor="middle" fill={color}>{symbol(key[i])}</text>
      </g>
    })}
    <path fill={gold} d={'M'+x+' 186l-5 9h10Z'}/>
  </Diagram>
}

const pi=Math.PI
export function Accumulation({id}:{id:string}){
  const round=id.includes('2007'),initial=round?-2.65:1.55
  const [x,set]=useState(initial)
  const start=round?-3:-1,stops=round?[-3,-2,0,2,3]:[-1,0,1,2,3]
  const first=box(start,3,round?-1.1:-1.25,round?1.1:2.2,33,305,15,100)
  const next=box(start,3,round?-.18:-1.15,round?1.77:.9,33,305,126,205)
  const f=round?semis:stepped,F=(v:number)=>accumulated(round,v)
  const data=stops.slice(0,-1).map((a,j)=>{
    const b=stops[j+1],u=Math.max(a,Math.min(x,0)),w=Math.min(b,Math.max(x,0))
    const fn=round?f:j===0?()=>1:j===3?()=>0:j===1?(t:number)=>t*t-1:(t:number)=>2*(1-(2-t)**2)
    return {a,b,u,w,fn}
  })
  const description=round?'从零点向左积，积分方向也会反过来。中间两块大半圆与外侧小半圆的面积比为四比一。':'用一段同符号、同端点的示例曲线说明增减，数值只对应示例。被积函数跳跃时，累计量仍连续，但接点两侧斜率可以不同。'
  return <Diagram title={round?'从原点向左积也会变号':'高度能跳跃，累计量仍然连续'} description={description} height={232}
    caption={(round?'':'示例　')+'$F('+decimal(x)+')\\approx '+decimal(F(x),4)+'$'}
    note={description+(x<0?' 当前从右向左，阴影按反向积分计入。':x>2&&!round?' 越过二后，新增积分为零。':'')}
    legend={<><Key>被积函数</Key><Key color={blue}>累计量</Key><Key color={gold} dot>当前上限</Key></>}
    controls={<><Slide label="积分上限" value={x} min={start} max={3} set={set} step={.01}/>
      <Tabs label="跳到分段处" options={stops} value={stops.indexOf(x)} set={i=>set(stops[i])}/></>}
    onPoint={u=>set(+bound(mix(start,3,(u-33)/272),start,3).toFixed(2))} reset={()=>set(initial)}>
    {[first,next].map((area,i)=><g key={i}>
      <Stroke pts={[area.at(start,0),area.at(3,0)]} width={1.1} color={muted}/>
      <Stroke pts={[area.at(0,area.y0),area.at(0,area.y1)]} width={1.1} color={muted}/>
      <text x={10} y={area.top+9} fill={i?blue:green}>{i?'F':'f'}</text>
      {stops.map(t=><text key={t} x={area.X(t)} y={area.bottom+15} textAnchor="middle">{t}</text>)}
    </g>)}
    <Guideline pts={[first.at(x,first.y1),next.at(x,next.y0)]} color={gold}/>
    {data.map(({a,b,u,w,fn},i)=><g key={i}>
      {w>u&&<path d={region([first.at(u,0),...first.graph(fn,u,w),first.at(w,0)])} fill={gold} opacity=".24"/>}
      <Stroke pts={first.graph(fn,a,b)}/>
      <Stroke pts={next.graph(F,a,b)} color={blue}/>
    </g>)}
    {!round&&<><Point xy={first.at(0,1)} open r={3.3}/><Point xy={first.at(0,-1)} r={3.3}/>
      <Point xy={first.at(2,2)} r={3.3}/><Point xy={first.at(2,0)} open r={3.3}/></>}
    <Point xy={first.at(x,f(x))} color={gold}/>
    <Point xy={next.at(x,F(x))} color={gold}/>
  </Diagram>
}

export function Inflect({id}:{id:string}){
  const shortened=id.startsWith('p3')
  const hi=shortened?1.5:2
  const [u,pick]=useState(0),[mode,choose]=useState(0)
  const f=(v:number)=>pi*v*Math.sin(pi*v)+2*Math.cos(pi*v)
  const derivative=(v:number)=>pi*v*Math.cos(v*pi)-Math.sin(v*pi)
  const curvature=(v:number)=>-pi*v*Math.sin(pi*v)
  const a=box(-.5,hi,-6,6,30,307,10,172),x=u/100
  const slope=(v:number)=>f(x)+pi*(v-x)*derivative(x)
  const fn=mode?curvature:f
  const line=(p:XY,q:XY)=>[p,q]
  return <Diagram title="二阶导在零处触轴，在 π 处穿轴" description="切换原函数和二阶导数。前者在横坐标为 π 时穿过切线，后者也只在那里改变符号。"
    caption={'$x='+decimal(x)+'\\pi$　$y^{\\prime\\prime}\\approx '+decimal(curvature(x),3)+'$'}
    note={x===0?'在零的两侧，$-x\\sin x$ 都是负的。二阶导在这里等于零，曲线仍在切线下方。':x===1?'此处左边二阶导为负，右边为正，凹凸确实改变。再把横坐标代回，拐点为 $(\\pi,-2)$。':'移动到零或 $\\pi$，先看切线的两侧，再换成二阶导图。原题给的是开区间，空心端点不参加判断。'}
    controls={<>
      <Tabs label="显示哪一幅图" value={mode} set={choose} options={['原函数与切线','二阶导数']}/>
      <Slide label="横坐标" value={u} min={-49} max={100*hi-1} set={pick} display={decimal(x)+'π'}/>
      <Tabs label="二阶导数为零处" value={[0,100].indexOf(u)} set={i=>pick(i*100)} options={['检查 0','检查 π']}/>
    </>}
    onPoint={v=>pick(bound(Math.round(100*mix(-.5,hi,(v-30)/277)),-49,100*hi-1))}
    reset={()=>{pick(0);choose(0)}}>
    <Stroke pts={line(a.at(-.5,0),a.at(hi,0))} width={1.2} color={muted}/>
    <Stroke pts={line(a.at(0,-6),a.at(0,6))} width={1.1} color={muted}/>
    <Guideline pts={line(a.at(1,-6),a.at(1,6))}/>
    <Cut x={30} y={10} w={277} h={162}>
      {!mode&&<Stroke pts={a.graph(slope)} width={1.7} color={gold} dash/>}
      <Stroke pts={a.graph(fn,-.5,1)} color={mode?blue:green}/>
      <Stroke pts={a.graph(fn,1,hi)}/>
    </Cut>
    {[-.5,hi].map(v=><Point key={v} xy={a.at(v,fn(v))} open color={v<0&&mode?blue:green}/>)}
    <Point xy={a.at(x,fn(x))} color={gold}/>
    {[-.5,0,1,hi].map((v,i)=><text key={v} x={a.X(v)} y={192} textAnchor="middle">{['−π/2','0','π',shortened?'3π/2':'2π'][i]}</text>)}
  </Diagram>
}
