import {scene,range,modes,plane,Stroke,Chart,Point,seq,gold,green,blue,muted,r,f,Key,Guideline,Steps,par,Label,Table,factorial,type Collection} from '../model'

export const examples={
  homogeneous:scene('同一条射线上的方向场',[range('射线斜率 u',-1,1.5,.5,.1),modes('微分方程',['1 + y/x','(y/x)²'])],(u,i)=>{
    const p=plane(0,3,-2,3,true,268,166),slope=(v:number)=>i?v*v:1+v
    const m=slope(u),end=Math.min(3,u>0?3/u:u<0?-2/u:3)
    const seg=(x:number,y:number,big:boolean)=>{
      const k=slope(y/x),h=(big?.23:.115)/Math.hypot(1,k)
      return <Stroke pts={[p.at(x-h,y-k*h),p.at(x+h,y+k*h)]} color={big?gold:muted} width={big?3:1.1}/>
    }
    return {
      desc:'方向场与一条过原点的射线。橙色小线段在射线不同位置保持平行。',
      plot:<Chart p={p} x={[0,1,2,3]} y={[-2,-1,1,2,3]}>
        {seq(6,1).map(k=><g key={k}>{seq(11,-4).map(j=><g key={j}>{seg(k/2,j/2,false)}</g>)}</g>)}
        <Stroke pts={[p.at(0,0),p.at(end,end*u)]}/>
        {[.2,.44,.68,.92].map(x=><g key={x}>{seg(x*end,u*x*end,true)}</g>)}
        <Point xy={p.at(0,0)} open/>
      </Chart>,
      legend:<><Key>射线</Key><Key color={gold}>方程给出的斜率</Key></>,
      caption:r`$y'=${f(m)}$，$xu'=${f(m-u)}$`,
      note:Math.abs(m-u)<1e-8?r`此时 $F(u)=u$，射线本身就是解。分离变量时除以 $F(u)-u$ 会漏掉它。`:r`在 $x>0$ 上，射线斜率是 $u$，小线段斜率是 $F(u)$。`+(i?'试把两者调成相同。':'两者总差 1，解曲线会穿过这条射线。')
    }
  }),
  'order-reduce':scene('降一阶会留下哪个自由度',[range('平移常数 B',-2,2,1,.25),range('斜率中的常数 A',-1,2,.5,.25)],(b,a)=>{
    const p=plane(0,3,-4.5,4),v=(x:number)=>x-1+a*Math.exp(-x),y=(x:number)=>x*x/2-x-a*Math.exp(-x)
    return {
      desc:'缺少因变量的微分方程。改变积分常数 B 能使解曲线整体上移下移，斜率曲线保持原位。',
      plot:<Chart p={p} x={[0,1,2,3]} y={[-4,-2,2,4]}>
        <Stroke pts={p.graph(y)} color={muted} dash/>
        <Stroke pts={p.graph(v)} color={blue}/>
        <Stroke pts={p.graph(x=>y(x)+b)}/>
        <Stroke pts={[p.at(1,y(1)),p.at(1,y(1)+b)]} color={gold}/>
        <Point xy={p.at(1,y(1)+b)}/>
      </Chart>,
      legend:<><Key>解曲线</Key><Key color={blue}>斜率 p</Key><Key color={muted} dash>B = 0</Key></>,
      caption:r`$y(0)=${f(b-a)}$，$y'(0)=${f(a-1)}$`,
      note:r`解 $p'+p=x$ 得 $p=x-1+Ae^{-x}$。再积一次，$y=x^2/2-x-Ae^{-x}+B$。先只移 $B$，再改 $A$，观察哪一个会改变初始斜率。`
    }
  }),
  bernoulli:scene('取倒数之前，先保留零解',modes('初值 y(0)',['0','1','2','−1'],1),i=>{
    const a=[0,1,2,-1][i],k=a===0?0:1/a-1
    const p=plane(0,2,-3,4.2),z=(x:number)=>x+1+k*Math.exp(x)
    // For y(0)=2 the denominator first vanishes in (1,2).
    let left=1,right=2
    if(a===2)for(let j=0;j<48;j++){const x=(left+right)/2;if(z(x)>0)left=x;else right=x}
    return {
      desc:'伯努利方程的解及其倒数。倒数降到零时，初值解不能作为有限的函数值通过这一点。',
      plot:<Chart p={p} x={[0,1,2]} y={[-2,2,4]}>
        {a!==0&&<Stroke pts={p.graph(z)} color={blue}/>}
        <Stroke pts={a?p.graph(x=>1/z(x),0,a===2?left-.025:2):p.graph(()=>0)}/>
        {a===2&&<Guideline pts={[p.at(left,-3),p.at(left,4)]} color={gold}/>}
        <Point xy={p.at(0,a)}/>
      </Chart>,
      legend:<><Key>初值解 y</Key>{a!==0&&<Key color={blue}>线性方程的解 z</Key>}</>,
      caption:[r`$y\equiv0$`,'$z=x+1$',r`$z=x+1-\tfrac12e^x$`,'$z=x+1-2e^x$'][i],
      note:!a?'零函数满足原式，却不能取倒数。先记录这一支，才可继续处理非零初值。':r`由 $y'+y=xy^2$ 得 $z'-z=-x$。`+(a===2?r`$z$ 在 $x\approx${f(left)}$ 变为零，$y=1/z$ 向上无界，不能跨过去拼接初值解。`:'蓝线给出倒数，绿线才是原方程的解。改用初值 2 观察区间的限制。')
    }
  }),
  'exact-ode':scene('补上只与 y 有关的一项',[range('代入 y',-2,2,1,.25),modes('补上的函数 h(y)',['0','y','y²'])],(y,i)=>{
    const h=[0,1,2*y][i],b=['','+y','+y^2'][i],s=['','+1','+2y'][i]
    return {
      board:<Steps active={2} lines={[
        ['试取势函数',r`$F=x^2y+x${b}$`],
        ['对 x 求偏导',r`$F_x=2xy+1=M$`],
        ['对 y 求偏导',r`$F_y=x^2${s}$`],
        ['检查差额',r`$N-F_y=2y-${par(h)}=${f(2*y-h)}$`]
      ]}/>,
      caption:i===2?'整个区域都吻合':h===2*y?'只在这个高度恰好吻合':'还缺一项',
      note:i===2?r`此时两个偏导在整个平面上都正确。再给 $F$ 加任意常数，等值线族仍相同。`:r`目标是 $N=x^2+2y$。改变 $y$，试着找到一种补法，使所有高度上的差额都为零。`
    }
  }),
  'euler-ode':scene('把等比刻度拉成等距刻度',range('选择幂指数 m',-3,3,2),m=>{
    const p=plane(0,8,0,1,false,244),cx=(i:number)=>p.X(2**i),tx=(i:number)=>p.X((i+3)*8/6),b=m*m-4
    return {
      desc:'上方按 x 等比例取样，下方按 t 等距离取样。一对相邻刻度的 x 相差一倍，t 总相差 ln 2。',
      plot:<>
        <Label at={[168,21]}>x 翻倍时，y 乘以 {f(2**m,3)}</Label>
        <path d="M38 49H303M38 143H303" stroke={muted}/>
        {seq(7,-3).map(i=><g key={i}>
          <Stroke pts={[[cx(i),49],[tx(i),143]]} color={i===0?gold:blue} width={1.45}/>
          <Point xy={[cx(i),49]} r={2.7} color={i===0?gold:green}/>
          <Point xy={[tx(i),143]} r={3} color={i===0?gold:green}/>
          {i>=0&&<text x={cx(i)} y={41} textAnchor="middle">{2**i}</text>}
          <text x={tx(i)} y={163} textAnchor="middle">{i}</text>
        </g>)}
        <Label at={[168,189]}>新变量 t / ln 2　每次加 1</Label>
      </>,
      caption:r`$x^2y''+xy'-4y=${b===0?'0':b+'y'}$`,
      note:r`试取 $y=x^{${m}}$，换元后 $Y=e^{${m}t}$，故 $Y''-4Y=(${par(m)}^2-4)Y$。`+(b===0?'等式成立，换成相反的指数再试。':'调整指数，使右边的系数为零。')
    }
  }),
  separate:scene('温差等于零时，能不能直接相除',range('初始温差 C',-10,10,6,.5),c=>{
    const p=plane(0,2,-10,10)
    return {
      desc:'指数衰减的正温差、负温差或零温差。两侧温度都向室温靠近。',
      plot:<Chart p={p} x={[0,.5,1,1.5,2]} y={[-10,-5,5,10]} names={['t','温差']}>
        {[-10,-5,0,5,10].map(n=><Stroke key={n} pts={p.graph(t=>n*Math.exp(-2*t))} color={muted} width={1} dash/>)}
        <Stroke pts={p.graph(t=>c*Math.exp(-2*t))}/><Point xy={p.at(0,c)} color={gold}/>
      </Chart>,
      caption:c?r`$y= ${f(c)}e^{-2t}$`:'零温差会一直保持',
      note:c?r`分离变量并积分得到 $\ln|y|=-2t+C_1$。当前初值为${c<0?'负':'正'}，还原时用相同的符号。时刻 1 的温差约为 $${f(c*Math.exp(-2))}$。`:'把零代回原方程，两侧都是零。如果一开始除以 y 而没有检查，就会漏掉这条平衡解。'
    }
  }),
  'linear-ode':scene('试一个积分因子，把左端合成乘积导数',range('积分因子的指数系数 k',-2,4,1),k=>{
    const mu=k===0?'1':r`e^{${k===1?'':k}x}`
    return {
      board:<Steps lines={[
        ['原方程',r`$y'+2y=x$`],
        ['同乘因子',r`$\mu=${mu}$，$\mu y'+2\mu y=x\mu$`],
        ['乘积求导',r`$(\mu y)'=\mu y'+\mu'y$`],
        ['逐项比较',r`$2\mu-\mu'=(2-${par(k)})\mu=${2-k}\mu$`]
      ]} active={3}/>,
      caption:k===2?'两项正好能合并':'乘积导数还对不上',
      note:k===2?r`直接积分 $(e^{2x}y)'=xe^{2x}$，再除回积分因子，得 $y=x/2-1/4+Ce^{-2x}$。`:r`要使式子对任意 $y$ 成立，系数差须恒为零。调节 $k$，直到 $\mu'=2\mu$。`
    }
  }),
  superposition:scene('两条非齐次解还能怎样组合',[range('u 前的系数 a',-1,2,.5,.25),range('v 前的系数 b',-1,2,.5,.25)],(a,b)=>{
    const p=plane(0,2,-2.25,4.25),u=(x:number)=>1+Math.exp(-x),v=(x:number)=>1-Math.exp(-x)
    return {
      desc:'两条曲线都满足 y 加一阶导数等于一，组合后的右端由权重之和决定。',
      plot:<Chart p={p} x={[0,1,2]} y={[-2,-1,1,2,3,4]}>
        <Stroke pts={p.graph(u)} color={blue} dash/><Stroke pts={p.graph(v)} color={gold} dash/>
        <Stroke pts={p.graph(x=>a*u(x)+b*v(x))}/>
      </Chart>,
      legend:<><Key color={blue} dash>u</Key><Key color={gold} dash>v</Key><Key>au + bv</Key></>,
      caption:r`$y=au+bv$ 满足 $y'+y=${f(a+b)}$`,
      note:r`$u=1+e^{-x},v=1-e^{-x}$。`+(a+b===1?'权重之和是 1，得到原非齐次方程的一个解。':a+b===0?'权重相加为零，右端抵消，得到齐次解。':'要让组合仍解原方程，试把权重之和调到 1。')
    }
  }),
  characteristic:scene('让指数函数代入后恰好为零',range('指数 r',0,3,1.5,.05),a=>{
    const p=plane(0,3,-.45,2.2),v=(t:number)=>(t-1)*(t-2)
    return {
      desc:'特征多项式的两个零点给出两条指数解。',
      plot:<Chart p={p} x={[0,1,2,3]} y={[0,1,2]} names={['r','P']}>
        <Stroke pts={p.graph(v)}/>
        <Guideline pts={[p.at(a,0),p.at(a,v(a))]}/>
        <Point xy={p.at(a,v(a))} color={gold} r={5}/>
      </Chart>,
      point:p.readX,
      caption:r`$P(${f(a)})=${f(v(a),4)}$`,
      note:r`试 $y=e^{rx}$。左端 $y''-3y'+2y$ 化成 $P(r)e^{rx}$。`+(v(a)?'指数函数不会取零，要让多项式的值变成零。':'找到一条解了。再找另一个交点，两种不同指数给出两条线性无关的解。')
    }
  }),
  'nth-order':scene('重根能消掉多少次多项式',[range('算子次数 m',1,5,3),range('多项式的次数 k',0,6,2)],(m,k)=>{
    const term=(n:number)=>{
      if(n>k)return '0'
      const a=factorial(k)/factorial(k-n)
      return '$'+(a===1?'':a)+(k===n?'':k-n===1?'x':'x^{'+(k-n)+'}')+'e^{2x}$'
    }
    return {
      board:<Table columns={['作用次数','结果']} rows={seq(m+1).map(n=>[n,term(n)])} active={m}/>,
      caption:k<m?'被完全消掉，是齐次解':'还留有非零项',
      note:r`每作用一次 $D-2$，只对 $e^{2x}$ 前的多项式求一次导数。要使 $(D-2)^{${m}}y=0$，次数不能超过 $${m-1}$。`
    }
  }),
  particular:scene('重根时，特解要多乘几次 x',modes('试取的特解',['Aeˣ','Axeˣ','Ax²eˣ','Ax³eˣ']),n=>{
    return {
      board:<Steps lines={[
        ['目标',r`$(D-1)^2y=e^x$`],
        ['令 y = eˣu',r`$u=A x^{${n}}$`],
        ['去掉指数',r`$u''=1$`],
        ['代入检验',r`$u''=${['0','0','2A','6Ax'][n]}$`]
      ]} active={3}/>,
      caption:n===2?'取 A = 1/2，右端恰好为 1':n<2?'试解被消掉了，无法匹配':'结果还带 x，不能匹配常数',
      note:n===2?r`代回得到一条特解 $x^2e^x/2$。可再任意加上 $(C_1+C_2x)e^x$。`:'特征根 1 是二重根，先试齐次解之外最低的次数。是否成功，要比较结果的完整形式。'
    }
  }),
  'ode-model':scene('离目标越远，调整得越快',[range('初始值',0,10,2,.25),range('调节速度 k',.25,2,1,.25)],(a,k)=>{
    const p=plane(0,5,0,10),v=(t:number)=>5+(a-5)*Math.exp(-k*t)
    return {
      desc:'数值从不同初始位置向五靠近，改变调节系数会改变靠近的速度。',
      plot:<Chart p={p} x={[0,1,2,3,4,5]} y={[0,5,10]} names={['t','y']}>
        <Guideline pts={[p.at(0,5),p.at(5,5)]} color={blue}/>
        <Stroke pts={p.graph(v)}/><Point xy={p.at(0,a)}/>
        <Point xy={p.at(1/k,v(1/k))} color={gold}/>
      </Chart>,
      caption:r`初始变化率 $k(5-y_0)=${f(k*(5-a),4)}$`,
      note:r`目标为 5。`+(a===5?'起点已经达到目标，曲线始终水平。':r`橙点时刻 $1/k\approx ${f(1/k)}$，与目标的差距只剩原来的 $1/e$，此时 $y\approx ${f(v(1/k))}$。`)
    }
  }),
} satisfies Collection
