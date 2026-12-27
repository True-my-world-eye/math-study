import {useState} from 'react'
import {blue,gold,green,muted,decimal} from './Frame'
import {markets,purchaseMix} from './market'
import {box,Diagram,Guideline,Key,Point,Slide,Stroke,Tabs,bound,Cut} from './Diagram'

export function PriceCurve({id}:{id:string}){
  const item=markets[id]
  const {range:[a,b,h],presets,variable,label,title,init,f,rate,compare}=item
  const [q,set]=useState(init)
  const values=Array.from({length:181},(_,i)=>f(a+(b-a)*i/180)).concat(presets.map(p=>f(p[0])))
  const min=Math.min(...values),max=Math.max(...values)
  const margin=(max-min)*.084
  const area=box(a,b,min-margin,max+margin,30,301,26,157)
  const y=f(q),slope=rate(q)
  const caption=label+' $\\approx '+decimal(y,4)+'$'
  const explanation=(slope===null?'':(q===a?'右侧斜率':q===b?'左侧斜率':'切线斜率')+'约为 $'+decimal(slope,4)+'$。')+compare(q)
  const start=presetIndex(q)
  function presetIndex(x:number){return presets.findIndex(p=>Math.abs(p[0]-x)<1e-7)}
  const count=Math.round((b-a)/h)
  const place=(v:number)=>set(Number((a+v*h).toPrecision(12)))
  const hasCorner=id==='p3-2024-14'
  const axis=variable==='P_A'?'Pₐ':variable
  const zero=area.Y(0)
  return <Diagram title={title} description={label+'随自变量变化的图，当前点为 '+decimal(q,4)+'，'+decimal(y,4)} caption={caption}
    note={explanation} legend={<><Key>{label}</Key><Key color={gold}>{slope===null&&hasCorner?'两侧切线':'当前点与切线'}</Key></>}
    controls={<><Slide label={axis} max={count} value={Math.round((q-a)/h)} display={decimal(q,4)} set={place}/>
      <Tabs label="比较取值" options={presets.map(p=>p[1])} value={start} set={i=>set(presets[i][0])}/></>}
    onPoint={x=>place(Math.round(count*bound((x-area.left)/(area.right-area.left),0,1)))}
    reset={()=>set(init)}>
    <path d="M30 15V161H308" stroke={muted} fill="none"/>
    {zero>31&&zero<152&&<><Guideline pts={[[30,zero],[300,zero]]}/><text x={23} y={zero+4} textAnchor="end">0</text></>}
    <text x={35} y={15} fill={green}>高 {decimal(max,3)}</text>
    <text x={297} y={198} textAnchor="end">低 {decimal(min,3)}</text>
    <text x={30} y="178" textAnchor="middle">{decimal(a)}</text>
    <text x={301} y="178" textAnchor="middle">{decimal(b)}</text>
    <Cut x={28} y={21} w={275} h={140}>
      {hasCorner&&<Guideline color={blue} pts={[area.at(20,y>50?y:50),[area.X(20),161]]}/>}
      {hasCorner?<><Stroke pts={area.graph(f,a,20)}/><Stroke pts={area.graph(f,20,b)}/></>:<Stroke pts={area.graph(f,a,b,200)}/>}
      {slope!==null&&<Stroke pts={area.graph(x=>y+slope*(x-q),q-(b-a)*.17,q+(b-a)*.17,1)} color={gold} width={1.9}/>}
      {slope===null&&hasCorner&&<Stroke pts={[area.at(15,50),area.at(20,50),area.at(25,0)]} color={gold} width={1.9}/>}
      <Guideline pts={[area.at(q,y),[area.X(q),161]]} color={gold}/>
    </Cut>
    <Point xy={area.at(q,y)} color={gold} r={5.4}/>
    <text x="164" y="178" textAnchor="middle" fill={gold}>{axis} = {decimal(q,4)}</text>
  </Diagram>
}

export function AveragePurchase(){
  const [n,set]=useState(6)
  const m=box(0,1,0,4.5,35,289,24,166)
  const k=n/10,{average,price,rate}=purchaseMix(k)
  return <Diagram title="同一段价格走势，买入时间不同" description="价格从二升到四，购买速度由滑块调整。总买入量固定为一，买得越晚，平均价格越高。"
    caption={'买入均价 $\\approx '+decimal(average,4)+'$'}
    note={'示例取 $p(t)=2+2t$，买入速度 $q^{\\prime}(t)=1'+(k<0?'':'+')+decimal(k)+'(2t-1)$。总增持一份，按时间平均总是三，按份数平均则取决于买入时机。'}
    legend={<><Key>价格</Key><Key color={blue}>买入速度</Key><Key color={gold} dash>买入均价</Key></>}
    controls={<><Slide min={-10} max={10} value={n} set={set} label="买入时机" display={n<0?'偏早':n?'偏晚':'均匀'}/>
      <Tabs label="比较策略" options={['前期多买','匀速','后期多买']} value={[-10,0,10].indexOf(n)} set={i=>set((i-1)*10)}/></>}
    reset={()=>set(6)}>
    <path d="M35 15V166H302" fill="none" stroke={muted}/>
    {[0,1,2,3,4].map(y=><text key={y} x="27" y={m.Y(y)+4} textAnchor="end">{y}</text>)}
    {[0,.5,1].map(x=><text key={x} x={m.X(x)} y="189" textAnchor="middle">{x}</text>)}
    <text x="308" y="171">t</text>
    <Stroke pts={[m.at(0,0),...m.graph(rate),m.at(1,0)]} color={blue} fill={blue} width={1.9}/>
    <Stroke pts={m.graph(price)}/>
    <Guideline color={gold} pts={[m.at(0,average),m.at(1,average)]}/>
  </Diagram>
}
