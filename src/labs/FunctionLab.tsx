import {useMemo,useState,type ReactNode} from 'react'
import {RotateCcw} from 'lucide-react'
import {arc,ensure,format,tex as r,type Findings} from './common'
import {bisect,bounded,derivative,expression,integrate,limitRows,sampleData,type CurveFn} from './numerics'
import {gold,mint,Plane,Spot} from './Graphs'
import {Line,Poly} from './draw'
import {Explanation,LabError,LabTable,Results} from './Output'
import {MathTex} from '../ui/Math'
import {numberValue} from '../core/numeric'
import {Elimination,Product} from './Matrices'

export type WorkItem=Findings&{picture?:ReactNode,formula?:string}
type Field=[label:string,initial:string]
export type WorkDef={
  fields:Field[],choices:[string,string[]][],solve:(...args:string[])=>WorkItem
}
export const readable=(v:number)=>Number.isFinite(v)?format(v,10):'未定义或越界'
function tick(range:number){
  const k=10**Math.floor(Math.log10(range/5))
  return Math.ceil(range/(5*k))*k
}
function FunctionPlot({f,a,b,x,y,slope,fill=false,dots=[]}:{f:CurveFn,a:number,b:number,x?:number,y?:number,slope?:number,fill?:boolean,dots?:number[]}){
  const lo=Math.min(a,b),hi=Math.max(a,b),width=hi-lo
  const samples=arc(lo,hi,520).map(t=>[t,f(t)])
  const ys=samples.map(v=>v[1]).filter(Number.isFinite).sort((a,b)=>a-b)
  if(!ys.length)return <LabError>在这个范围内没有可绘制的函数值。</LabError>
  const bound=Math.max(1e-4,Math.abs(ys[Math.floor(ys.length*.02)]),Math.abs(ys[Math.floor(ys.length*.98)]))
  const low=Math.max(-1.6*bound,Math.min(0,ys[0])),high=Math.min(1.6*bound,Math.max(0,ys.at(-1)!))
  const height=Math.max(high-low,1e-4)
  const base=Math.min(lo-width*.13,0),end=Math.max(hi+width*.13,0)
  const floating=end-base>width*2
  const xMin=floating?lo-width*.12:base,xMax=floating?hi+width*.12:end
  const yMin=low-height*.18,yMax=high+height*.18
  const runs:number[][][]=[]
  let run:number[][]=[]
  for(const [t,v] of samples){
    const outside=!Number.isFinite(v)||v>yMax||v<yMin
    if(outside||run.length&&Math.abs(v-run.at(-1)![1])>height*.68){
      if(run.length>1)runs.push(run)
      run=[]
    }
    if(!outside)run.push([t,v])
  }
  if(run.length>1)runs.push(run)
  const step=tick(width)
  return <div className="plot-wrap">
    <Plane height={242} xrange={[xMin,xMax]} yrange={[yMin,yMax]} xt={step} yt={tick(height)} label="函数在所选区间的取样图">{w=><>
      {runs.map((points,i)=><g key={i}>
        {fill&&<Poly w={w} fill width={0} points={[[points[0][0],0],...points,[points.at(-1)![0],0]]}/>}
        <Poly w={w} points={points} width={2.3}/>
      </g>)}
      {dots.map(v=><Line w={w} key={v} a={[v,0]} b={[v,f(v)]} dash/>)}
      {x!==undefined&&y!==undefined&&Number.isFinite(y)&&<>
        {slope!==undefined&&<Line w={w} a={[lo,y+(lo-x)*slope]} b={[hi,y+(hi-x)*slope]} dash/>}
        <Spot w={w} u={x} v={y} color={gold}/>
      </>}
    </>}</Plane>
  </div>
}
export const workDefs:Record<string,WorkDef>={
  function:{
    fields:[['函数 f(x)','x^3-3x+1'],['观察点 x','0.5'],['绘图左端','-2.3'],['绘图右端','2.3']],
    choices:[['正弦',['sin(x)','pi/3','-pi','pi']],['绝对值尖点',['abs(x)','0','-2','2']],['垂直渐近线',['1/x','1','-3','3']],['取对数',['ln(x)','1','0.05','5']]],
    solve:(s,t,l,h)=>{
      const f=expression(s),x=bounded(t,'观察点'),a=bounded(l,'绘图区间左端',-1e4,1e4),b=bounded(h,'绘图区间右端',-1e4,1e4)
      ensure(b>a&&b-a>=.0001,'请按从左到右的顺序给出绘图区间，宽度至少为 0.0001。')
      ensure(x>=a&&x<=b,'观察点应落在绘图区间内。')
      const {y,estimate,left,right,h:step}=derivative(f,x)
      return {
        values:[['函数值',readable(y),mint],['导数估计',estimate===undefined?'无法确认':readable(estimate),gold],['左差商',readable(left)],['右差商',readable(right)]],
        picture:<FunctionPlot f={f} a={a} b={b} x={x} y={y} slope={estimate}/>,
        formula:estimate===undefined?undefined:'y-'+bracket(y)+r`\approx `+bracket(estimate)+'(x-'+bracket(x)+')',
        why:r`在观察点两侧用两个步长做中心差分，再用外推减小截断误差，并分别外推左右差商以排查尖点。表中左右差商按 $h=`+format(step)+r`$ 计算。导数估计稳定时，金色虚线表示局部切线。`,
        note:estimate===undefined?'两侧数值不一致、精度不足或函数无定义。请回到导数定义检查。':'这里只检查有限个点，不能据此证明可导。图形按有限点取样，过陡或过大的部分会截断。'
      }
    }
  },
  limit:{
    fields:[['函数 f(x)','(x-sin(x))/x^3'],['趋近的点','0']],
    choices:[['重要极限',['sin(x)/x','0']],['有理化',['1/(sqrt(1+x)+1)','0']],['左右不同',['abs(x)/x','0']],['振荡',['sin(1/x)','0']]],
    solve:(s,l)=>{
      const f=expression(s),x=bounded(l,'趋近的点',-10000,10000)
      const rows=limitRows(f,x)
      const last=rows.slice(-4)
      const valid=last.every(p=>Number.isFinite(p.left)&&Number.isFinite(p.right))
      const values=last.flatMap(p=>[p.left,p.right])
      const rough=valid&&Math.max(...values)-Math.min(...values)<.001*Math.max(1,Math.abs(values[0]))
      return {
        values:[['给定点的函数值',readable(f(x))],['末四行趋势',rough?'两侧接近':'仍需分析',gold]],
        table:{head:['步长 h','f(a − h)','f(a + h)','两侧差的绝对值'],rows:rows.map(v=>[v.h,readable(v.left),readable(v.right),readable(Math.abs(v.left-v.right))])},
        why:'让 h 每次减为原来的十分之一，分别计算左右两侧的值。先看每一列是否稳定，再看左右是否相同。某一点没有函数值，并不影响在它附近讨论极限。',
        note:'小量相减时，末几行往往会损失有效数字。例如 x − sin x 应先展开再相减。数表只提供线索，不能证明极限存在。'
      }
    }
  },
  integral:{
    fields:[['被积函数 f(x)','sin(x)'],['下限 a','0'],['上限 b','pi'],['初始等分数 n','12']],
    choices:[['多项式',['x^3+2x','0','1','4']],['圆周率',['4/(1+x^2)','0','1','24']],['反向积分',['exp(x)','1','0','8']],['内部奇点',['1/x','-1','1','16']]],
    solve:(s,l,h,k)=>{
      const f=expression(s),a=bounded(l,'积分下限',-1e4,1e4),b=bounded(h,'积分上限',-1e4,1e4),n=bounded(k,'初始等分数',2,2048,true)
      const I=integrate(f,a,b,n)
      return {
        values:[['4n 等分近似值',format(I.w,12),mint],['误差量级参考',I.stable?I.estimate:'暂不可靠',gold]],
        picture:<FunctionPlot f={f} a={a} b={b} fill/>,
        table:{head:['计算方式','分段数','积分值'],rows:[['辛普森',n,I.u],['辛普森',2*n,I.v],['辛普森',4*n,I.w],['两点高斯',2*n+1,I.other]]},
        why:r`把区间均分成偶数段，每两段用通过三个采样点的抛物线代替原曲线。令 $h=(b-a)/n$，复化辛普森公式为
$$S_n=\frac h3\left(f_0+4f_1+2f_2+\cdots+4f_{n-1}+f_n\right).$$
若函数足够光滑且已进入四阶收敛区间，可用 $|S_{4n}-S_{2n}|/15$ 估计误差。再用不同节点的高斯公式交叉检查。阴影表示积分区域，横轴下方的面积按负值计。`+(a>b?'此处上限小于下限，计算结果已自动反号。':''),
        note:I.stable?'仅适用于有限区间的正常积分。数值吻合也无法排除奇点或高频振荡。':'两种算法或不同分段的结果不够一致。请检查是否有奇点、跳跃或振荡，尝试分段再算。'
      }
    }
  },
  bisection:{
    fields:[['函数 f(x)','x^3-x-1'],['左端点 a','1'],['右端点 b','2'],['最多迭代次数','32']],
    choices:[['平方根',['x^2-2','1','2','28']],['余弦不动点',['cos(x)-x','0','1','32']],['两端同号',['x^2','-1','1','12']],['间断点',['1/x','-1','1','15']]],
    solve:(s,l,h,k)=>{
      const f=expression(s),a=bounded(l,'左端点',-1e4,1e4),b=bounded(h,'右端点',-1e4,1e4),n=bounded(k,'迭代次数',1,60,true)
      ensure(b-a>=.0001,'右端点需比左端点至少大 0.0001。')
      const {x,y,width,steps,good}=bisect(f,a,b,n)
      return {
        values:[['最终中点',format(x,12),mint],['残差 |f(x)|',Math.abs(y),gold],['末区间长度',width],['已迭代',steps.length+' 次']],
        picture:<FunctionPlot f={f} a={a} b={b} x={x} y={y} dots={[a,b]}/>,
        table:steps.length?{head:['轮次','左端','右端','中点','中点函数值'],rows:steps.map((v,i)=>[i+1,v.a,v.b,v.x,v.y])}:undefined,
        why:steps.length?'连续函数在两个端点异号，区间内至少有一个零点。每轮计算中点，把函数值同号的端点替换成中点。只要连续且变号的前提成立，中点到区间内某个零点的距离不超过末区间长度的一半。':'至少一个端点已经给出零值，无需继续二分。',
        note:good?'请先确认区间内连续。若有多个零点，这里只跟踪其中一个。':'残差仍较大，不宜把这个中点当作根。请增加迭代次数或检查是否存在间断点。'
      }
    }
  },
  scalar:{
    fields:[['数学表达式','(sqrt(5)+1)/2']],
    choices:[['分数',['1/3+1/7']],['三角函数',['sin(pi/6)+cos(pi/3)']],['指数对数',['ln(e^3)']],['组合运算',['(2^5-1)/sqrt(3)']]],
    solve:s=>{
      const v=numberValue(s)
      ensure(v!==undefined,'未能计算出有限实数，请检查括号、定义域或数值范围。')
      return {values:[['十进制近似',format(v,14),mint],['科学记数法',v.toExponential(9)]],
        why:'先算括号内的表达式，再算乘方、正负号、乘除和加减。幂按从右到左结合。例如 −2^2 等于 −4，(−2)^2 等于 4。百分号把数除以 100，三角函数用弧度。',
        note:'计算采用浮点数。需要精确分数时可在草稿上保留分式。中间结果的绝对值不得超过 10¹⁵。'}
    }
  },
  data:{
    fields:[['样本数据','12, 13, 11, 15, 14, 13, 16, 10']],
    choices:[['有序样本',['1,2,3,4,5']],['有离群值',['2 3 2 3 3 4 2 30']],['重复观测',['4 4 4 4']]],
    solve:s=>{
      const {data,n,mean,variance,population,median,m2}=sampleData(s)
      return {
        values:[['样本量',n],['均值',mean,mint],['样本方差 S²',variance,gold],['样本标准差 S',Math.sqrt(variance)],['以 n 为分母的方差',population],['中位数',median],['最小值',data[0]],['最大值',data[n-1]]],
        table:{head:['次序 i','顺序统计量','离均差平方','经验分布函数'],rows:data.map((v,i)=>[i+1,v,(v-mean)**2,(data.findLastIndex(z=>z===v)+1)/n])},
        why:r`离均差平方和为 `+format(m2)+r`。作为总体方差的无偏估计时，除以 $n-1$ 得样本方差。描述这组数据本身时也常除以 $n$，解题时要看清定义。经验分布函数在观测值处统计不大于该值的比例，重复观测一起计入。`
      }
    }
  }
}
function bracket(v:number){return '('+format(v,6).replace(/e([+-]?\d+)/,r`\times 10^{$1}`)+')'}
function FormulaBench({id,args}:{id:string,args?:string[]}){
  const def=workDefs[id],init=()=>args?.slice()??def.fields.map(v=>v[1])
  const [values,update]=useState(init)
  const item=useMemo(()=>{
    try{return def.solve(...values)}catch(e){return (e as Error).message}
  },[def,values])
  return <div className="work-formula">
    <div className="surface pad stack function-input">
      <div className="between"><h2>{id==='data'?'输入样本':'输入表达式'}</h2><button className="text-link" onClick={()=>update(init())}><RotateCcw/>重置</button></div>
      {def.fields.map(([label],i)=>{
        const set=(s:string)=>update(values.map((v,k)=>k===i?s:v))
        return <label className="work-field" key={label}><span>{label}</span>
          {id==='data'?<textarea value={values[i]} maxLength={6000} onChange={e=>set(e.target.value)}/>:<input spellCheck={false} autoComplete="off" value={values[i]} onChange={e=>set(e.target.value)} maxLength={240}/>}
        </label>
      })}
      <div className="actions">{def.choices.map(([label,v])=><button className="pill" key={label} onClick={()=>update(v)}>{label}</button>)}</div>
      {id==='data'?<p className="meta">用空格、逗号或换行分开各项，最多 500 项。填入原始的观测值，不要附加单位。</p>:
        <div className="expression-help">
          <p>常数用 <code>pi</code>、<code>e</code>，乘方用 <code>^</code>。{id!=='scalar'&&'唯一变量为 x。'}三角函数取弧度。</p>
          <p>支持 sqrt、cbrt、abs、exp、ln、log10、sin、cos、tan、arcsin、arccos、arctan 等。建议给参数和分母加括号。</p>
          <p>小量可用 <code>log1p(x)</code> 计算 ln(1+x)，用 <code>expm1(x)</code> 计算 exp(x)−1。</p>
          <p>例如 <code>{id==='scalar'?'ln(2)/(1+sqrt(3))':'sin(x)/(1+x^2)'}</code></p>
        </div>}
    </div>
    {typeof item==='string'?<LabError>{item}</LabError>:<div className="stack work-output">
      <section className="surface pad stack">
        {item.picture}
        <Results values={item.values}/>
        {item.formula&&<MathTex block s={item.formula}/>}
        {item.table&&<LabTable table={item.table}/>}
      </section>
      <Explanation text={item.why} note={item.note}/>
    </div>}
  </div>
}
export default function Workbench({id,args}:{id:string,args?:string[]}){
  return id==='matrix'?<Elimination args={args}/>:id==='product'?<Product args={args}/>:<FormulaBench id={id} args={args}/>
}
