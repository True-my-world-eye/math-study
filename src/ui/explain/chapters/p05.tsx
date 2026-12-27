import {scene,range,modes,f,r,pct,Label,green,blue,muted,gold,seq,plane,Chart,Stroke,Guideline,type Collection} from '../model'

import {normalCDF,binomial,binomialRange,Bell,pdf} from '../probability'
export const examples={
  chebyshev:scene('同样一个尾事件，上界有多宽松',[range('偏离均值 k 个标准差',.5,3.5,2,.1),modes('总体',['标准正态','等概率取 ±1'])],(a,i)=>{
    const actual=i?Number(a<=1):2*normalCDF(-a),cap=Math.min(1,1/a**2)
    return {
      desc:'上方色带是由方差得到的概率上界，下方色带是具体总体分布给出的实际尾概率。',
      plot:<>
        {[cap,actual].map((v,k)=><g key={k}>
          <Label at={[28,37+85*k]} anchor="start">{k?'实际尾概率':'切比雪夫界与 1 取小'}</Label>
          <Label at={[307,37+85*k]} anchor="end" color={k?green:blue}>{pct(v,4)}</Label>
          <rect x={28} y={52+85*k} width={280} height={26} rx={4} fill={muted} opacity=".13"/>
          <rect x={28} y={52+85*k} width={280*v} height={26} rx={3} fill={k?green:blue} opacity=".84"/>
        </g>)}
      </>,
      caption:r`$P(|X|\ge ${f(a)})\le ${a<1?'1':'1/'+f(a*a)}$`,
      note:'两个模型都均值为 0、方差为 1。'+(i?'这两个取值的绝对值都等于 1，取 k = 1 时恰好压线，等号也要算。':'上界只用了方差，实际的正态尾部衰减更快。')
    }
  }),
  lln:scene('重复测量，超出误差带的概率会怎样',range('投掷次数 n',10,200,40,10),n=>{
    const low=2*n/5,high=3*n/5,exact=2*binomialRange(n,.5,0,low)
    const cap=Math.min(1,25/n),p=plane(0,1,0,.275)
    return {
      desc:'公平硬币正面频率落在零点四与零点六之间的柱用绿色标出，等于边界或在外侧的柱为橙色。',
      plot:<Chart p={p} x={[0,.2,.4,.6,.8,1]} y={[.1,.2]} names={['','概率']}>
        {seq(n+1).map(k=><Stroke key={k} pts={[p.at(k/n,0),p.at(k/n,binomial(n,.5,k))]} color={k<=low||k>=high?gold:green} width={Math.min(7,195/n)}/>)}
        {[.4,.6].map(x=><Guideline key={x} pts={[p.at(x,0),p.at(x,.27)]}/>)}
      </Chart>,
      caption:'偏差至少 0.1 的概率约为 '+pct(exact,4),
      note:r`独立抛掷，频率方差为 $1/(4n)$。切比雪夫不等式给出上界 $25/n$，与 1 取小后约为 $${f(cap,5)}$。实际概率用二项分布逐项相加。`
    }
  }),
  clt:scene('把横轴标准化后，再比较分布形状',[range('独立试验次数 n',5,100,15,5),modes('成功概率 p',['0.2','0.5'])],(n,i)=>{
    const q=i?.5:.2,s=Math.sqrt(n*q*(1-q)),p=plane(-4,4,0,.56),z=(k:number)=>(k-n*q)/s
    return {
      desc:'二项计数标准化后每根柱的面积是原概率，蓝色虚线为标准正态密度。',
      plot:<Chart p={p} x={[-3,-2,-1,0,1,2,3]} y={[.2,.4]} names={['z','密度']}>
        {seq(n+1).map(k=>{
          const h=binomial(n,q,k)*s
          return <rect key={k} x={p.X(z(k-.5))} y={p.Y(h)} width={p.X(z(k+.5))-p.X(z(k-.5))} height={p.Y(0)-p.Y(h)} fill={green} fillOpacity=".23" stroke={green} strokeWidth={.8}/>
        })}
        <Stroke pts={p.graph(pdf)} color={blue} dash/>
      </Chart>,
      caption:r`$Z=(X-${f(n*q)})/\sqrt{${f(s*s)}}$`,
      note:r`每根柱宽 $1/\sqrt{np(1-p)}$，调整高度使面积等于概率。增大样本量，比较偏斜程度和钟形曲线的贴合度。图仅显示标准化后 $[-4,4]$ 的部分。`
    }
  }),
  'laplace-clt':scene('至少与超过，第一个被计入的整数不同',[range('阈值 k',43,65,60),modes('事件',['至少 k 次','超过 k 次'])],(k,i)=>{
    const n=k+i,a=(n-.5-50)/5,b=(n-50)/5,v=binomialRange(100,.5,n,100)
    return {
      desc:'一百次公平投掷的正面次数，实线给出连续性修正后的左边界，虚线标记原来的整数中心。',
      plot:<Bell shade={[[a,4]]} marks={[a,b]}/>,
      caption:r`精确概率约 $${f(v,6)}$，修正后约 $${f(normalCDF(-a),6)}$`,
      note:r`百次公平投掷中，第一根计入的柱是 ${n}，左边缘在 ${n-.5}。减均值 50 再除以标准差 5，得到 $${f(a)}$。若直接用整数中心，近似为 $${f(normalCDF(-b),6)}$。`
    }
  }),
} satisfies Collection
