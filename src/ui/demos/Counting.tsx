import {useState} from 'react'
import {Notebook} from './Notebook'
import {Axes,green,blue,gold,muted,decimal} from './Frame'
import {Diagram,Guideline,Key,Point,Slide,Stroke,Tabs,box,bound,region,trace} from './Diagram'
import {ballPairs,factory,geometricMix,piece,switchBox,waitTime} from './chance'

const pct=(p:number)=>decimal(p*100,2)+'%'
const colors=['var(--red)','var(--sky)','var(--mint)']
const base=(v:number)=>v===0?0:v<3?1:2

export function Balls({id}:{id:string}){
  const replaced=id.includes('2009')
  const [m,change]=useState(replaced?0:1),[k,condition]=useState(0)
  const [cell,choose]=useState(4)
  const tag=replaced?['红','黑','白']:['红','白','黑']
  const ball=(i:number)=>tag[base(i)]==='红'?'#ee6554':tag[base(i)]==='白'?'#f1f4f4':'#17191a'
  const all=ballPairs(!m,!!k)
  const possible=Array.from({length:9},(_,index)=>all.filter(p=>3*p.i+p.j===index))
  const x=Math.floor(cell/3),y=cell%3
  const hit=possible[cell]
  const ids=Array.from({length:6},(_,i)=>i)
  const name=(i:number)=>tag[base(i)]+[1,1,2,1,2,3][i]
  const cap='$P(X='+x+',Y='+y+(k?'\\mid X+Y=2':'')+')='+hit.length+'/'+all.length+'$'
  return <Notebook title="按颜色计数，按带编号的小球列举" reset={()=>{choose(4);condition(0);change(replaced?0:1)}}
    controls={<><Tabs label="放回方式" options={['有放回','不放回']} value={m} set={change}/>
      <Tabs label="缩小样本空间" options={['全部结果','排除'+tag[2]+'球']} value={k} set={condition}/></>}
    caption={cap}
    note={'每行代表第一次取出的球，每列代表第二次。'+(m?'不放回，去掉同一编号的对角格。':'有放回，同一个球可以出现两次。')+(k?' 只保留没有'+tag[2]+'球的取法。':'')+' 有序取法等可能。'+(m!==Number(!replaced)?' 当前切换到了变式。':'')}>
    <div className="pair-view">
      <div className="ball-grid" aria-label="按编号区分两次取球">
        <b>①↓</b>
        {ids.map(b=><span key={b} style={{color:colors[base(b)]}}>{name(b)}</span>)}
        {ids.map(a=><div key={a} className="pair-line">
          <span style={{color:colors[base(a)]}}>{name(a)}</span>
          {ids.map(b=>{
            const pair=all.find(p=>p.a===a&&p.b===b)
            return <button type="button" className={pair&&hit.includes(pair)?'hit':''} disabled={!pair} key={b}
              aria-label={'先取'+name(a)+'再取'+name(b)} onClick={()=>{if(pair)choose(3*pair.i+pair.j)}}>
              {pair?<><i style={{background:ball(a)}}/><i style={{background:ball(b)}}/></>:'–'}
            </button>
          })}
        </div>)}
      </div>
      <div className="joint-grid">
        <div className="meta">X 数{tag[0]}球，Y 数{tag[1]}球</div>
        <div className="joint-data">
          <span>次数</span>{[0,1,2].map(j=><b key={j}>Y={j}</b>)}
          {[0,1,2].map(i=><div className="pair-line" key={i}>
            <b>X={i}</b>
            {[0,1,2].map(j=><button type="button" key={j} aria-label={'X 等于 '+i+' 且 Y 等于 '+j} aria-pressed={3*i+j===cell} onClick={()=>choose(3*i+j)}>{possible[3*i+j].length}</button>)}
          </div>)}
        </div>
        <span className="meta">点任意一格，核对取法和分母</span>
      </div>
    </div>
  </Notebook>
}

export function UpdatedBoxes(){
  const [m,set]=useState(1)
  const [k,choose]=useState(2)
  const {first,posterior,follow,total}=switchBox(!m)
  const weights=k?posterior:[.5,.5]
  const chance=k===2?follow:first
  return <Diagram title="优品来自哪一箱" description="长条总高度表示选择该箱的权重，填实的部分表示在这一箱中继续抽中一等品的联合权重。" caption={['$P(B_1)=0.4$','$P(A_2\\mid B_1)=0.75$','$P(B_2\\mid B_1)\\approx '+decimal(total,5)+'$'][k]}
    note={['等概率选箱。第二箱的一等品占比更高，第一次成功更可能来自它。','得知首次成功，将原有两条成功路径的权重除以 0.4，得到后验选箱概率。',m?'权重已更新，各箱还要各减去一件优品。将两条实色部分的权重相加。':'改作有放回的变式。首次结果仍然改变选箱权重，但箱内一等品比例恢复原值。'][k]}
    legend={<><Key dot>第一箱</Key><Key color={blue} dot>第二箱</Key></>}
    controls={<><Tabs label="抽取阶段" options={['第一次','已成功','再取一次']} value={k} set={choose}/>
      {k===2&&<Tabs label="抽取方式" options={['有放回','不放回']} value={m} set={set}/>}</>} reset={()=>{choose(2);set(1)}}>
    {[0,1].map(i=>{
      const x=43+154*i,w=96,color=[green,blue][i]
      const h=weights[i]*170,y=177-h
      const solid=k===1?h:h*chance[i]
      return <g key={i}>
        <rect x={x} y={y} width={w} height={h} fill={color} fillOpacity=".15" stroke={color} rx={3}/>
        <rect x={x} y={177-solid} width={w} height={solid} fill={color} opacity=".63" rx={2}/>
        <text x={x+w/2} y={y-10} textAnchor="middle">权重 {pct(weights[i])}</text>
        {k!==1&&<text x={x+w/2} y={169-solid} fill={color} textAnchor="middle" className="outlined">× {pct(chance[i])}</text>}
        <text x={x+w/2} y={196} textAnchor="middle">第{i?'二':'一'}箱</text>
      </g>
    })}
  </Diagram>
}

export function Factory(){
  const [n,set]=useState(20),[k,choose]=useState(80)
  const p=n/100,q=k/100
  const v=factory(p,q)
  return <Diagram title="选定一家再抽两件，会多出多少波动" description="比较选同一家工厂和每次重新选厂的合格件数方差。" caption={'方差差值 $'+decimal(v.same-v.different,5)+'$'}
    note="同厂时，合格率本身也随选厂改变。两厂合格率差得越多，与每次独立选厂相比，方差就增加得越多。将两个合格率调成一样再看。"
    controls={<><Slide label="一厂合格率" min={1} max={99} value={n} set={set} display={n+'%'}/>
    <Slide label="二厂合格率" min={1} max={99} value={k} set={choose} display={k+'%'}/></>}
    reset={()=>{set(20);choose(80)}}
    legend={<><Key dot>厂内</Key><Key color={gold} dot>厂间</Key><Key color={blue} dot>重新选厂</Key></>}>
    {[0,.25,.5,.75,1].map(z=><g key={z}>
      <Guideline pts={[[29+275*z,29],[29+275*z,171]]}/>
      <text x={29+275*z} y="192" textAnchor="middle">{z}</text>
    </g>)}
    <text x={30} y={24} className="outlined">同厂抽两件　{decimal(v.same,4)}</text>
    <rect x={29} y={42} width={v.varIn*275} height={32} fill={green} fillOpacity=".82"/>
    <rect x={29+275*v.varIn} y={42} width={v.varBetween*275} height={32} fill={gold} fillOpacity=".82"/>
    <text x={30} y={113} className="outlined">每抽一件重新选厂　{decimal(v.different,4)}</text>
    <rect x={29} y={127} width={v.different*275} height={32} fill={blue} fillOpacity=".82"/>
  </Diagram>
}

export function Memoryless(){
  const [m,set]=useState(2),[n,choose]=useState(1)
  const a=geometricMix(m,n)
  const g=box(0,10,0,.55,38,299,26,164)
  return <Diagram title="已经等了几轮，会影响下一段吗" description="水平线是从头开始的尾概率。给定已等待轮数的尾概率随已等待轮数增加。"
    caption={'$P(X>m+n\\mid X>m)\\approx '+decimal(a.after,5)+'$'}
    note={'最初两组各占一半。等过 '+m+' 轮仍未结束时，每轮延续概率为二分之一的那组占比约 '+pct(a.posterior)+'。从头等 '+n+' 轮的尾概率是 '+decimal(a.base,5)+'。'}
    legend={<><Key color={blue} dash>从头开始</Key><Key dot>已经等待</Key></>}
    controls={<><Slide label="已经等待 m 轮" value={m} max={10} set={set}/>
      <Slide label="接下来 n 轮" min={1} max={4} value={n} set={choose}/></>} reset={()=>{set(2);choose(1)}}>
    <Axes x={38} y={164} xname="m" yname="概率"/>
    {[0,.25,.5].map(h=><text key={h} x={32} y={g.Y(h)+4} textAnchor="end">{h}</text>)}
    <Guideline pts={[g.at(0,a.base),g.at(10,a.base)]} color={blue}/>
    {Array.from({length:11},(_,k)=><g key={k}>
      <Point xy={g.at(k,geometricMix(k,n).after)} r={m===k?6:3.8} color={m===k?gold:green}/>
      <text x={g.X(k)} y={183} textAnchor="middle">{k}</text>
    </g>)}
  </Diagram>
}

export function Stick(){
  const [n,set]=useState(37)
  const cut=n/100
  const {small,large,ratio}=piece(cut)
  const pos=(v:number)=>29+138*v
  const color=(a:boolean)=>a?gold:green
  return <Diagram title="同一段短边，切点可以落在两处" description="长度二的线段分成两段，左右两个对称切点给出同样的短段，标出两端满足条件的区域。"
    caption={'$X='+decimal(small)+',\\ Y='+decimal(large)+',\\ Y/X\\approx '+decimal(ratio,3)+'$'}
    note={'蓝色两段对应短边不超过当前长度的所有切点，概率为 '+pct(small)+'。越靠近中点，短边越长，长短比越小。'}
    controls={<><Slide label="切点 U" value={n} set={set} min={1} max={199} display={decimal(cut)}/>
      <Tabs label="对称位置" value={[50,100,150].indexOf(n)} options={['0.5','1','1.5']} set={i=>set((i+1)*50)}/></>}
    onPoint={x=>set(Math.round(bound((x-29)/138,.01,1.99)*100))}
    reset={()=>set(37)}>
    {[[cut,47],[2-cut,103]].map(([p,y])=><g key={y}>
      <path d={'M29 '+y+'H'+pos(p)} stroke={color(p<=1)} strokeWidth={8}/>
      <path d={'M'+pos(p)+' '+y+'H305'} stroke={color(p>1)} strokeWidth={8}/>
      <path d={'M'+pos(p)+' '+(y-12)+'v24'} stroke="var(--text)" strokeWidth={1.6}/>
      <text x={pos(p)} y={y-18} textAnchor="middle">{decimal(p)}</text>
    </g>)}
    {[0,1,2].map(x=><text key={x} x={pos(x)} y="191" textAnchor="middle">{x}</text>)}
    <path d="M29 162H305" stroke={muted} strokeWidth={7}/>
    <path d={'M29 162H'+pos(small)+'M305 162H'+pos(2-small)} stroke={blue} strokeWidth={7}/>
    {[small,2-small].map((t,i)=><Guideline key={i} pts={[[pos(t),121],[pos(t),166]]}/>)}
  </Diagram>
}

export function Lift(){
  const [n,set]=useState(34),[k,mode]=useState(0)
  const d=k?[0,5,25,45,60]:[0,5,25,55,60]
  const m=box(0,60,0,30,35,303,34,163)
  const w=(x:number)=>waitTime(x,!!k)
  const gap=w(n)
  return <Diagram title="等电梯的时间是锯齿状的" description="刚错过一次发车要等待整个班距，越靠近下一次发车等待越短，跨过整点按下一小时计。"
    caption={'到达后等 $'+decimal(gap)+'$ 分钟'}
    note={k?'若每二十分钟发车一次，平均等待为十分钟。':'蓝色两小段应跨整点合并成十分钟的班距。长班距更容易被碰上，平均等待为 $35/3$ 分钟。'}
    controls={<><Tabs label="比较发车安排" value={k} options={['原时刻表','等间隔']} set={mode}/>
      <Slide label="每小时第几分钟到达" value={n} max={60} step={.5} set={set}/></>}
    onPoint={x=>set(Math.round(bound((x-35)/268,0,1)*120)/2)} reset={()=>{set(34);mode(0)}}>
    <Axes x={35} y={163} xname="" yname="等待时间"/>
    {[0,10,20,30].map(v=><text key={v} x={26} y={m.Y(v)+4} textAnchor="end">{v}</text>)}
    {d.map((u,i)=>{
      const v=d[i+1],color=i===0||i===3?blue:green
      const a=i?u+.0001:u
      return <g key={u}>
        {v!==undefined&&<>
          <path d={region([m.at(u,0),...trace(1,t=>m.at(t?v:u,w(t?v:a))),m.at(v,0)])} fill={color} opacity=".18"/>
          <Stroke pts={[m.at(u,w(a)),m.at(v,w(v))]} color={color}/>
          {i>0&&<Point xy={m.at(u,w(a))} open color={color}/>}
        </>}
        <Point xy={m.at(u,w(u))} color={color}/>
        <text x={m.X(u)} y={185} textAnchor="middle">{u}</text>
      </g>
    })}
    <Guideline pts={[m.at(n,0),m.at(n,gap)]} color={gold}/>
    <Point xy={m.at(n,gap)} color={gold} r={5.4}/>
  </Diagram>
}
