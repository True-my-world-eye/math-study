import {useState} from 'react'
import {Axes,blue,decimal,gold,green,muted} from './Frame'
import {Cut,Diagram,Guideline,Key,Point,Slide,Stroke,Tabs,box,bound} from './Diagram'
import {sketches} from './sketches'

const compact=(y:number)=>y!==0&&(Math.abs(y)<.0005||Math.abs(y)>=10000)?y.toExponential(2).replace('e',' × 10^{')+'}':decimal(y,3)
export function SketchPlot({id}:{id:string}){
  const {title,formula,axis,range,init,notes,pole,asymptote,marks,f,slope,change}=sketches[id]
  const [stage,choose]=useState(3)
  const [x,set]=useState(init)
  const [a,b,c,d]=range
  const fixed=axis==='R'
  const m=box(a,b,c,d,24,301,22,175)
  const segments=pole===undefined?[[a,b]]:[[a,pole-.005],[pole+.005,b]]
  const y=f(x)
  const outside=x===pole||y>d||y<c
  const slopeHere=slope(x)
  const tLabel=axis??'y'
  const caption=stage<3?'$'+formula+'$':x===pole?'$x='+decimal(x)+'$ 没有定义':
    '$'+tLabel+'='+compact(y)+'$　$'+tLabel+"'="+compact(slopeHere)+'$'
  const description=stage!==3||x===pole?notes[stage]:
    (outside?'当前点在图框之外。':'')+(slopeHere===0?'切线水平。':slopeHere>0?'切线向右上倾斜。':'切线向右下倾斜。')+
      (change(x)===0?'这里是拐点。':change(x)>0?'曲线向上弯。':'曲线向下弯。')+notes[3]
  const points=marks.filter(p=>p.type==='hole'||p.type==='edge'||stage>=1&&p.type!=='bend'||stage>=2)
  return <Diagram title={title} description={title+'。'+notes[stage]} caption={caption} note={description}
    legend={<>
      {asymptote&&<Key color={blue} dash>渐近线</Key>}
      {stage>=1&&<Key color={gold} dot>极值点</Key>}
      {stage>=2&&marks.some(p=>p.type==='bend')&&<Key color={blue} dot>拐点</Key>}
      {stage===3&&<Key>函数</Key>}
    </>}
    controls={<>
      <Tabs label="分步作图" options={[fixed?'端点':'渐近线','极值','凹凸','连线']} value={stage} set={choose}/>
      {stage===3&&<Slide label={fixed?'销量 x':'沿曲线移动 x'} min={a} max={b} step={.05} value={x} set={set} display={decimal(x,2)}/>}
    </>}
    onPoint={stage===3?u=>set(Math.round(20*bound(a+(u-24)*(b-a)/277,a,b))/20):undefined}
    reset={()=>{set(init);choose(3)}}>
    <Axes x={m.X(0)} y={m.Y(0)} top={9} bottom={184} left={12} right={322} yname={tLabel}/>
    <Cut x={m.left-1} y={m.top-2} w={279} h={156}>
      {pole!==undefined&&<Guideline color={blue} pts={[m.at(pole,c),m.at(pole,d)]}/>}
      {asymptote&&<Guideline color={blue} pts={m.graph(v=>asymptote[0]*v+asymptote[1],a,b,1)}/>}
      {id==='p2-1988-14'&&<Guideline pts={[m.at(1,0),m.at(1,2)]}/>}
      {stage>=1&&points.map(p=>p.type==='stationary'&&
        <Stroke key={p.x} color={gold} width={1.35} pts={[[m.X(p.x)-21,m.Y(f(p.x))],[m.X(p.x)+21,m.Y(f(p.x))]]}/>)}
      {stage>=2&&points.map(p=>p.type==='bend'&&
        <Stroke key={p.x} color={blue} width={1.35} pts={m.graph(v=>f(p.x)+slope(p.x)*(v-p.x),p.x-(b-a)*.06,p.x+(b-a)*.06,1)}/>)}
      {stage===3&&<>
        {segments.map(([a,b])=><Stroke key={a} pts={m.graph(v=>bound(f(v),c-(d-c),d+(d-c)),a,b,288)}/>)}
        {!outside&&<>
          <Guideline color={muted} pts={[m.at(x,0),m.at(x,y)]}/>
          <Stroke pts={m.graph(v=>y+slopeHere*(v-x),x-(b-a)*.105,x+(b-a)*.105,1)} width={1.75} color={gold}/>
        </>}
      </>}
    </Cut>
    {pole!==undefined&&pole!==0&&<text x={m.X(pole)+6} y={m.Y(0)+18} fill={blue}>{pole}</text>}
    {points.map(p=>{
      const xy=m.at(p.x,p.y??f(p.x))
      const color=p.type==='stationary'?gold:p.type==='bend'?blue:green
      return <g key={p.x}>
        <Point xy={xy} color={color} open={p.type==='hole'}/>
        {p.label&&<text x={xy[0]+p.dx} y={xy[1]+p.dy} textAnchor={p.align??'middle'} fill={color} className="outlined">{p.label}</text>}
      </g>
    })}
    {stage===3&&!outside&&<circle cx={m.X(x)} cy={m.Y(y)} r="6.2" fill="none" stroke={gold} strokeWidth={1.7}/>}
  </Diagram>
}
