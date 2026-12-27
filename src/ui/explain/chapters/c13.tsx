import {scene,range,plane,Chart,Stroke,Point,green,blue,gold,muted,Guideline,Key,f,r,Tangent,Table,seq,sum,type Collection} from '../model'

export const examples={
  marginal:scene('多卖一件，为什么收入反而会下降',range('原销量 q',1,98,40),q=>{
    const p=plane(0,100,0,2700),v=(x:number)=>(100-x)*x,delta=v(q+1)-v(q)
    return {
      desc:'统一定价的总收益是一条开口向下的抛物线，移动销量，对比实际增加一件的收益和边际收益。',
      plot:<Chart p={p} x={[0,25,50,75,100]} y={[1000,2000]} names={['q','收益']}>
        <Stroke pts={p.graph(v)}/>
        <Tangent p={p} x={q} y={v(q)} m={100-2*q} color={blue} dash/>
        <Point xy={p.at(q,v(q))} color={gold}/><Point xy={p.at(q+1,v(q+1))} color={blue} r={3}/>
      </Chart>,
      point:p.readX,
      caption:r`边际收益 $${100-2*q}$，实际增收 $${delta}$ 元`,
      note:r`按 $p=100-q$ 统一定价。新卖出的一件收 ${99-q} 元，原来的 ${q} 件每件少收 1 元。净变动为 $${99-q}-${q}=${delta}$ 元。边际收益给的是瞬时变化率。`
    }
  }),
  elasticity:scene('涨价会让总收益增大吗',range('当前单价 p',1,59,20),p=>{
    const Q=120-2*p,E=2*p/Q,a=plane(0,60,0,1900),v=(x:number)=>x*(120-2*x)
    return {
      desc:'总收益曲线在需求弹性等于一时达到顶点。弹性不足一时单价提高会增加收益，超过一时反而降低。',
      plot:<Chart p={a} x={[0,15,30,45,60]} y={[600,1200,1800]} names={['p','收益']}>
        <Stroke pts={a.graph(v,0,30)}/><Stroke pts={a.graph(v,30,60)} color={blue}/>
        <Tangent p={a} x={p} y={v(p)} m={120-4*p} color={gold}/>
        <Point xy={a.at(p,v(p))} color={gold}/>
      </Chart>,
      point:a.readX,
      caption:r`$E=\dfrac{2p}{Q}\approx ${f(E,4)}$，$R'=${120-4*p}$`,
      note:r`需求 $Q=120-2p=${Q}$。由 $R'=Q(1-E)$，`+(E===1?'此处一阶变化为零。再看两侧，收益在这里最大。':E<1?'小幅涨价的好处大于销量下降带来的损失。':'销量对价格变化敏感，继续涨价将使总收益下降。')
    }
  }),
  surplus:scene('有人不再购买时，剩余怎样变化',range('统一成交价',0,10,5,.5),p=>{
    const wants=[9,8,6,5],buyer=wants.filter(u=>u>=p)
    const a=plane(0,4,0,10)
    return {
      desc:'四位顾客的最高愿付价格由柱高给出。成交价以下为实际支出，以上为消费者剩余。未成交的柱为灰色。',
      plot:<Chart p={a} y={[0,5,10]} names={['','愿付价']}>
        {wants.map((v,i)=><g key={v}>
          <rect x={a.X(i+.15)} y={a.Y(v)} width={.7*(a.X(1)-a.X(0))} height={a.Y(0)-a.Y(v)} fill={v>=p?green:muted} opacity={v>=p?.7:.25}/>
          {v>=p&&<rect x={a.X(i+.15)} y={a.Y(p)} width={.7*(a.X(1)-a.X(0))} height={a.Y(0)-a.Y(p)} fill={blue}/>}
        </g>)}
        <Stroke pts={[a.at(0,p),a.at(4,p)]} color={gold}/>
      </Chart>,
      legend:<><Key color={blue}>实际支出</Key><Key>消费者剩余</Key><Key color={gold}>成交价</Key></>,
      caption:r`${buyer.length} 人购买，消费者剩余 ${f(sum(buyer)-buyer.length*p)} 元`,
      note:r`四人的愿付价依次是 9、8、6、5 元。假设愿付价等于售价时也购买。只对实际购买者求和，愿付总额 ${sum(buyer)} 元，实付 ${f(buyer.length*p)} 元。`
    }
  }),
  'economic-ode':scene('供需差为正，价格向哪边走',[range('初始价格 p₀',.5,6,5,.25),range('时刻 t',0,2,.4,.05)],(a,t)=>{
    const p=plane(0,2,0,6.2),v=(s:number)=>3+(a-3)*Math.exp(-3*s),price=v(t)
    return {
      desc:'初始价格上下移动，所有价格曲线逐渐靠近供求均衡价三。',
      plot:<Chart p={p} x={[0,.5,1,1.5,2]} y={[1,3,5]} names={['t','价格']}>
        <Guideline pts={[p.at(0,3),p.at(2,3)]} color={blue}/>
        <Stroke pts={p.graph(v)}/>
        <Tangent p={p} x={t} y={price} m={9-3*price} color={gold}/>
        <Point xy={p.at(t,price)} color={gold}/>
      </Chart>,
      caption:r`$p\approx ${f(price,4)}$，$p'\approx ${f(9-3*price,4)}$`,
      note:r`需求约 $${f(12-2*price)}$，供给约 $${f(3+price)}$。令两者之差为价格变化率，得到 $p'=9-3p$。`+(a===3?'两边刚好相等，价格保持不动。':'价格离 3 的偏差每单位时间乘 $e^{-3}$。')
    }
  }),
  difference:scene('每天漏掉一半，再补六升',[range('初始水量',0,24,4),range('补水次数 n',1,10,3)],(a,n)=>{
    const p=plane(0,10,0,25),v=(k:number)=>12+(a-12)*.5**k
    return {
      desc:'水量只在每次补完后取样，点列从下方或上方接近十二升。',
      plot:<Chart p={p} x={[0,2,4,6,8,10]} y={[0,6,12,18,24]} names={['n','升']}>
        <Guideline pts={[p.at(0,12),p.at(10,12)]} color={blue}/>
        {seq(11).map(k=><g key={k}>
          <Stroke pts={[p.at(k,12),p.at(k,v(k))]} color={k===n?gold:muted} width={1.5}/>
          <Point xy={p.at(k,v(k))} color={k===n?gold:green} r={k===n?5:3.3}/>
        </g>)}
      </Chart>,
      caption:r`$y_{${n}}\approx ${f(v(n),6)}$ 升`,
      note:r`上次约有 $${f(v(n-1),6)}$ 升。与其每次先除 2 再加 6，不妨观察 $y_n-12$，它每次只需减半。`
    }
  }),
  'difference-force':scene('把每一期的指数增长先除掉',[range('初值 y₀',-2,3,1,.5),range('选中第 n 期',0,8,4)],(a,n)=>{
    return {
      board:<Table columns={['n','原量 yₙ','除以 2ⁿ 后','相邻差']} rows={seq(9).map(k=>[k,2**k*(a+k/2),a+k/2,k?.5:'—'])} active={n}/>,
      caption:r`$y_{${n}}=2^{${n}}\left(${f(a)}+\dfrac{${n}}2\right)=${f(2**n*(a+n/2))}$`,
      note:r`$y_{n+1}=2y_n+2^n$。两边除以 $2^{n+1}$ 后，每期刚好多出 $1/2$。累积 n 次产生 $n/2$，这解释了特解为什么需要额外乘 n。`
    }
  }),
} satisfies Collection
