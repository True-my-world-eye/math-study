import {useId,useState,useRef,useLayoutEffect,type ReactNode} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,ChevronLeft,ChevronRight,RotateCcw} from 'lucide-react'
import {MathTex} from '../ui/Math'
import {Section} from '../ui/Kit'
export const toNum=(v:number,d=2)=>Math.abs(v)<.5/10**d?(0).toFixed(d):v.toFixed(d)
export const fmt=(v:number,d=5)=>Number.isFinite(v)?String(Number(v.toFixed(d))):'无定义'
export const mint='var(--mint)',gold='var(--gold)',blue='var(--sky)',white='var(--bright)'
export type World={x:(n:number)=>number,y:(n:number)=>number,pt:(x:number,y:number)=>string,
  path:(start:number,end:number,f:(x:number)=>number,steps?:number)=>string}
export function Plane({children,xrange=[-2.15,3.4],yrange=[-1.35,8.4],xt=1,yt=2,label='函数图像',width=440,height=225,axisNames=['x','y']}:
  {children:(w:World)=>ReactNode,xrange?:number[],yrange?:number[],xt?:number,yt?:number,label?:string,width?:number,height?:number,axisNames?:string[]}){
  const id=useId().replace(/[^a-z0-9]/gi,'')
  const [a,b]=xrange,[c,d]=yrange
  const x=(n:number)=>(n-a)/(b-a)*width
  const y=(n:number)=>(d-n)/(d-c)*height
  const pt=(u:number,v:number)=>fmt(x(u),2)+','+fmt(y(v),2)
  const path=(start:number,end:number,f:(x:number)=>number,steps=160)=>{
    let s='',jump=true
    for(let i=0;i<=steps;i++){
      const z=start+(end-start)*i/steps,v=f(z)
      if(!Number.isFinite(v)||Math.abs(v)>1e6){jump=true;continue}
      s+=(jump?'M':' L')+pt(z,v)
      jump=false
    }
    return s
  }
  const xs:number[]=[],ys:number[]=[]
  for(let k=Math.ceil(a/xt);k*xt<b&&xs.length<60;k++)xs.push(k*xt)
  for(let k=Math.ceil(c/yt);k*yt<d&&ys.length<60;k++)ys.push(k*yt)
  const u=x(0),v=y(0)
  return <svg className="plot" viewBox={'0 0 '+width+' '+height} role="img" aria-label={label}>
    <defs>
      <pattern id={'g'+id} width={x(xt/2)-u} height={v-y(yt/2)} x={u} y={v} patternUnits="userSpaceOnUse">
        <path d={'M0 '+(v-y(yt/2))+'V0H'+(x(xt/2)-u)} fill="none" stroke="var(--grid-line)" strokeWidth="1.1"/>
      </pattern>
      <clipPath id={'clip'+id}><rect width={width} height={height} rx="5"/></clipPath>
    </defs>
    <g clipPath={'url(#clip'+id+')'}>
      <rect width={width} height={height} fill={'url(#g'+id+')'}/>
      <g stroke="var(--axis)" fill="none" strokeWidth="1.05">
        <path d={'M0 '+v+'H'+(width-7)+'m-6 -3.4 6 3.4 -6 3.4'}/>
        <path d={'M'+u+' '+height+'V6m-3.4 6 3.4 -6 3.4 6'}/>
      </g>
      <g className="axis-number">
        {xs.filter(n=>n!==0&&x(n)>10&&x(n)<width-15).map(k=><text key={k} x={x(k)} y={v+17} textAnchor="middle">{fmt(k,2)}</text>)}
        {ys.filter(n=>n!==0&&y(n)>15&&y(n)<height-8).map(k=><text key={k} x={u-10} y={y(k)+4} textAnchor="end">{fmt(k,2)}</text>)}
        <text textAnchor="end" x={u-8} y={v+16}>0</text>
        <text className="var" x={width-16} y={v-9}>{axisNames[0]}</text><text className="var" x={u+10} y={17}>{axisNames[1]}</text>
      </g>
      {children({x,y,pt,path})}
    </g>
  </svg>
}
export function Spot({w,u,v,label,color=mint,off=[10,-10]}:{w:World,u:number,v:number,label?:string,color?:string,off?:number[]}){
  return <g><circle cx={w.x(u)} cy={w.y(v)} r="8" fill={color} opacity=".14"/><circle cx={w.x(u)} cy={w.y(v)} r="4.5" fill={color} stroke="var(--plot-bg)" strokeWidth="1.6"/>{label&&<text x={w.x(u)+off[0]} y={w.y(v)+off[1]} fill={color} className="math-label">{label}</text>}</g>
}
export function Tangent({h,height}:{h:number,height?:number}){
  const q=1+h,k=2+h
  return <Plane height={height} label={h?'抛物线 y=x²，两点横坐标 1 和 '+fmt(q)+'，割线斜率 '+fmt(k)+'，切线斜率 2':'两点重合，抛物线在 (1,1) 处的切线斜率为 2'}>{w=><>
    <path d={'M'+w.pt(1,0)+' L'+w.pt(1,1)+' L'+w.pt(q,q*q)+' L'+w.pt(q,0)+' Z'} fill={gold} opacity=".065"/>
    <path d={'M'+w.pt(1,0)+'V'+w.y(1)+' M'+w.pt(q,0)+'V'+w.y(q*q)+' M'+w.pt(1,1)+' H'+w.x(q)}
      fill="none" stroke={gold} opacity=".55" strokeDasharray="3 4" strokeWidth="1.15"/>
    <path d={w.path(-1,3.5,x=>2*x-1,1)} stroke={blue} strokeWidth="1.9" fill="none"/>
    <path d={w.path(-2.2,3.3,x=>x*x)} stroke={mint} strokeWidth="3" strokeLinecap="round" fill="none"/>
    {h!==0&&<path d={w.path(-1.2,3.6,x=>1+k*(x-1),1)} stroke={gold} strokeWidth="2.25" strokeDasharray="7 5" fill="none"/>}
    <text x={w.x(-1.72)} y={w.y(5.35)} className="math-label" fill={mint}>f(x) = x²</text>
    <Spot w={w} u={1} v={1} label="P" off={[-15,-11]} color={mint}/>
    {h!==0&&<Spot w={w} u={q} v={q*q} label="Q" off={h<-.3?[-4,-13]:h<.3?[10,-13]:h>1.6?[-24,-1]:[11,-7]} color={gold}/>}
  </>}</Plane>
}
export function Integral({n,height}:{n:number,height?:number}){
  return <Plane height={height} xrange={[-.65,3.95]} yrange={[-1.5,11.5]} xt={1} yt={2} label={'用 '+n+' 个右端点矩形估算 0 到 3 的平方函数积分'}>{w=><>
    <path d={w.path(0,3,x=>x*x)+' L'+w.pt(3,0)+'Z'} fill={mint} opacity=".14"/>
    {Array.from({length:n},(_,i)=>{
      const x=3*(i+1)/n
      return <rect key={i} x={w.x(3*i/n)} y={w.y(x*x)} width={w.x(3/n)-w.x(0)} height={w.y(0)-w.y(x*x)} fill={gold} fillOpacity=".13" stroke={gold} strokeWidth=".95"/>
    })}
    <path d={w.path(-1,3.5,x=>x*x)} stroke={mint} strokeWidth="3" fill="none"/>
    <text x={w.x(.45)} y={w.y(8)} className="math-label" fill={mint}>y = x²</text>
  </>}</Plane>
}
export function Linear({a=1,b=0,c=0,d=1,height=225}:{a?:number,b?:number,c?:number,d?:number,height?:number}){
  const ratio=440/height,bound=Math.max(2.5,Math.abs(a)+Math.abs(b)+.5,(Math.abs(c)+Math.abs(d)+.5)*ratio)
  return <Plane height={height} xrange={[-bound,bound]} yrange={[-bound/ratio,bound/ratio]} xt={bound>6?2:1} yt={bound>6?2:1} label={'线性变换的单位正方形像，行列式 '+fmt(a*d-b*c)}>{w=><>
    <polygon points={[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>w.pt(u,v)).join(' ')} stroke={blue} fill="none" strokeDasharray="5 4"/>
    <polygon points={[[0,0],[a,c],[a+b,c+d],[b,d]].map(([u,v])=>w.pt(u,v)).join(' ')} stroke={mint} fill={mint} fillOpacity=".13" strokeWidth="2"/>
    <path d={'M'+w.pt(0,0)+'L'+w.pt(b,d)} stroke={gold} strokeWidth="3"/>
    <Spot w={w} u={a} v={c} label="u" off={[8,14]}/><Spot w={w} u={b} v={d} label="v" color={gold}/>
  </>}</Plane>
}
export const homeLabs=[
  {id:'tangent',title:'从割线到切线',subtitle:'导数的几何意义',topic:'derivative',sym:'h',min:.02,max:1.75,step:.01,start:1.25},
  {id:'riemann',title:'矩形逼近曲边面积',subtitle:'定积分的定义',topic:'riemann',sym:'n',min:2,max:80,step:1,start:7},
  {id:'linear',title:'矩阵怎样改变面积',subtitle:'行列式的几何意义',topic:'det-row',sym:'a',min:-2,max:2,step:.05,start:1.4}
]
export const sliderStyle=(v:number,min:number,max:number)=>({background:'linear-gradient(to right,var(--mint) '+(v-min)/(max-min)*100+'%,var(--track-bg) 0)'})
export function Slider({value,set,sym,min,max,step,name}:{value:number,set:(v:number)=>void,sym:string,min:number,max:number,step:number,name?:string}){
  return <label className="slider-row"><MathTex s={sym}/><input aria-label={name??sym} type="range" min={min} max={max} step={step} value={value} style={sliderStyle(value,min,max)} onChange={e=>set(Number(e.target.value))}/><output>{toNum(value,step>=1?0:step>=.1?1:2)}</output></label>
}
export function Legend({label,num,color}:{label:string,num:string,color?:string}){
  return <div className="legend"><i style={{backgroundColor:color}}/>{label}<b>{num}</b></div>
}
export const rectangleSum=(n:number)=>27*(n+1)*(2*n+1)/(6*n*n)
export function HomeExperiment(){
  const [i,set]=useState(0)
  const [val,change]=useState(homeLabs[0].start)
  const lab=homeLabs[i]
  const frame=useRef<HTMLDivElement>(null)
  const [height,resize]=useState(225)
  useLayoutEffect(()=>{
    const box=frame.current!
    const update=()=>resize(window.innerWidth>1110?Math.max(170,Math.min(525,Math.round(box.clientHeight*440/box.clientWidth))):225)
    const watcher=new ResizeObserver(update)
    update();watcher.observe(box)
    return ()=>watcher.disconnect()
  },[])
  const cycle=(next:number)=>{const n=(next+homeLabs.length)%homeLabs.length;set(n);change(homeLabs[n].start)}
  return <div className="home-exp">
    <Section title="图解实验"><div className="row compact-control">
      <button className="icon" aria-label="上一个实验" onClick={()=>cycle(i-1)}><ChevronLeft/></button><span>{i+1} / {homeLabs.length}</span>
      <button className="icon" aria-label="下一个实验" onClick={()=>cycle(i+1)}><ChevronRight/></button>
    </div></Section>
    <div className="experiment surface">
      <div className="exp-title"><Link to={'/lab/'+lab.id}><h3>{lab.title}</h3><ArrowUpRight/></Link><button className="icon" title="重置参数" aria-label="重置参数" onClick={()=>change(lab.start)}><RotateCcw/></button></div>
      <div className="plot-wrap" ref={frame}>{i===0?<Tangent height={height} h={val}/>:i===1?<Integral height={height} n={val}/>:<Linear height={height} a={val} b={.45} c={-.25} d={1}/>}</div>
      <div className="exp-below">
        <Slider {...lab} name={['割线间距','矩形个数','矩阵元素'][i]} value={val} set={change}/>
        <div className="legends">
          <Legend label={['割线斜率','矩形总面积','行列式'][i]} num={toNum([2+val,rectangleSum(val),val+.1125][i])} color={gold}/>
          <Legend label={['切线斜率','积分值','面积倍数'][i]} num={toNum([2,9,Math.abs(val+.1125)][i])} color={i===0?blue:mint}/>
        </div>
      </div>
      <Link className="card-foot" to={'/lab/'+lab.id}><span>{lab.subtitle}</span><span>展开实验 <ArrowUpRight/></span></Link>
    </div>
  </div>
}
