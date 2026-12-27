import {scene,range,plane,angle,type XY,pi,Stroke,trace,Chart,Guideline,gold,Point,r,f,Tangent,blue,Key,muted,green,Label,Table,binom,seq,Steps,factorial,modes,type Collection} from '../model'

export const examples={
  implicit:scene('沿椭圆寻找竖直切线',range('走过的参数角',0,360,60,1,v=>v+'°'),a=>{
    const p=plane(-2.35,2.35,-2.35,2.35,true),{at}=p
    const coords=(t:number):XY=>[2*Math.cos(t),Math.sqrt(3)*Math.sin(t)-Math.cos(t)]
    const [x,y]=coords(angle(a)),u=x+2*y,v=2*x+y,vertical=a%180===0
    return {
      desc:'椭圆上橙色点的切线，在两端变为竖直方向。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        <Stroke pts={trace(144,t=>at(...coords(2*pi*t)))}/>
        <Guideline pts={[at(0,y),at(x,y),at(x,0)]}/>
        <Stroke pts={[at(x-u,y+v),at(x+u,y-v)]} color={gold}/>
        <Point xy={at(x,y)} color={gold} r={5}/>
      </Chart>,
      caption:vertical?r`$x+2y=0$，切线为 $x=${f(x)}$`:r`$y'=-\dfrac{2x+y}{x+2y}\approx ${f(-v/u)}$`,
      note:r`动点约为 $(${f(x,2)},${f(y,2)})$。`+(vertical?'此处 $2x+y$ 仍非零，改把 $x$ 看作 $y$ 的函数可得 $dx/dy=0$。':'将角度调到 0° 或 180°，观察 $y\\prime$ 的系数消失时切线是否也消失。')
    }
  }),
  derivative:scene('看割线如何靠近切线',range('横坐标增量 h',-1.5,1.5,.9,.05),h=>{
    const p=plane(.4,3.6,0,12.4),x=2+h,y=x*x
    return {
      desc:'抛物线上一动点与定点的连线随增量缩小，趋近定点处的切线。',
      point:t=>p.readX(t)-2,
      plot:<Chart p={p} x={[1,2,3]} y={[4,8,12]}>
        <Stroke pts={p.graph(t=>t*t)}/>
        <Tangent p={p} x={2} y={4} m={4} color={blue} dash/>
        {h!==0&&<><Tangent p={p} x={2} y={4} m={4+h} color={gold}/>
          <Guideline pts={[p.at(2,4),p.at(x,4),p.at(x,y)]}/><Point xy={p.at(x,y)} color={gold}/></>}
        <Point xy={p.at(2,4)}/>
      </Chart>,
      legend:<><Key color={gold}>割线</Key><Key color={blue} dash>切线</Key></>,
      caption:h?r`$\dfrac{${f(y-4,4)}}{${f(h)}}=${f(4+h)}$`:'两点重合，割线斜率没有定义',
      note:h?r`横向变化 $${f(h)}$，纵向变化 $${f(y-4,4)}$。从两侧接近，斜率 $4+h$ 都趋于 4。`:'令 h 从两侧趋零才能得到导数 4。把零直接代进原差商会得到 0/0。'
    }
  }),
  differentiable:scene('接在同一点，左右斜率相同吗',[range('两边取点的距离',.05,1,.55,.05),modes('函数',['绝对值','平方','立方根'])],(h,i)=>{
    const p=plane(-1.1,1.1,-1.15,1.15,true),v=(x:number)=>[Math.abs(x),x*x,Math.cbrt(x)][i],l=-v(-h)/h,u=v(h)/h
    return {
      desc:'同一连续函数在零点的两条单侧割线。可导时左右斜率须趋于同一个有限数。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <Stroke pts={i===2?trace(110,t=>p.at((2*t-1)**3,2*t-1)):p.graph(v)} width={3}/>
        {[-h,h].map(x=><g key={x}>
          <Stroke pts={[p.at(0,0),p.at(x,v(x))]} color={x<0?blue:gold}/><Point xy={p.at(x,v(x))} color={x<0?blue:gold}/>
        </g>)}<Point xy={p.at(0,0)} r={3}/>
      </Chart>,
      caption:r`左差商约 $${f(l)}$，右差商约 $${f(u)}$`,
      note:['两个差商不随步长改变，却彼此不同。这是一个连续的尖角。','两边斜率符号不同，数值却都趋于零，所以零点可导。','两个差商相等，但都随距离缩小而无界增长，竖直切线不对应有限的导数。'][i]
    }
  }),
  'join-diff':scene('把左边的直线接到右边的抛物线',[range('左侧斜率 a',-1,3,2,.25),range('左侧截距 b',-3,2,0,.25)],(a,b)=>{
    const p=plane(0,2,-4,5),h=a+b
    return {
      desc:'左段为一次函数，右段为抛物线。先使空心点和实心点重合，再检查左右斜率。',
      plot:<Chart p={p} x={[0,.5,1,1.5,2]} y={[-3,-1,1,3,5]}>
        <Tangent p={p} x={1} y={1} m={2} color={gold} dash/>
        <Stroke pts={p.graph(x=>a*x+b,0,1)} color={blue}/>
        <Stroke pts={p.graph(x=>x*x,1,2)}/>
        <Point xy={p.at(1,h)} open color={blue} r={6}/><Point xy={p.at(1,1)}/>
      </Chart>,
      caption:h!==1?'两段尚未连续':a===2?'两段在接点连续且可导':'高度相同，斜率不同',
      note:r`左极限为 $a+b=${f(h)}$，右段点值为 1。`+(h!==1?'先调截距让空心点套在实心点外面。':a===2?'直线也与橙色的切线重合。':'左侧斜率为 '+f(a)+'，右段在接点的斜率为 2。试把左侧调到与虚线重合。')
    }
  }),
  tangent:scene('切线水平时，法线怎么办',range('切点横坐标 a',-.5,2.5,1.5,.05),a=>{
    const p=plane(-1.4,3.4,1,5.1,true),v=(x:number)=>(x-1)**2+2,k=2*(a-1)
    return {
      desc:'开口向上的抛物线，在同一切点绘制互相垂直的切线与法线，横纵坐标采用相同单位。',
      point:p.readX,
      plot:<Chart p={p} x={[-1,0,1,2,3]} y={[2,3,4,5]}>
        <Stroke pts={p.graph(v)}/>
        <Tangent p={p} x={a} y={v(a)} m={k} color={blue}/>
        <Tangent p={p} x={a} y={v(a)} m={k===0?Infinity:-1/k} color={gold}/>
        <Point xy={p.at(a,v(a))}/>
      </Chart>,
      legend:<><Key color={blue}>切线</Key><Key color={gold}>法线</Key></>,
      caption:k===0?'切线 y = 2，法线 x = 1':r`$k_{切}=${f(k)}$，$k_{法}\approx ${f(-1/k)}$`,
      note:r`切点约为 $(${f(a)},${f(v(a))})$。法线方向取 $(-k,1)$。把 $a$ 调到 1，直接从方向向量读出竖直线。`
    }
  }),
  differential:scene('用切线估算平方根',range('输入增量 h',-2,2,.04,.02),h=>{
    const p=plane(1.9,6.1,1.25,2.65),x=4+h,s=2+h/4,y=Math.sqrt(x)
    return {
      desc:'开平方根号曲线和它在四处的切线。曲线凹向下，切线给出的估计高于真值或与之相同。',
      plot:<Chart p={p} x={[2,3,4,5,6]} y={[1.5,2,2.5]}>
        <Stroke pts={p.graph(Math.sqrt)}/><Tangent p={p} x={4} y={2} m={.25} color={blue}/>
        <Stroke pts={[p.at(x,s),p.at(x,y)]} color={gold} width={3}/>
        <Point xy={p.at(x,s)} color={blue} open r={6}/><Point xy={p.at(x,y)}/>
      </Chart>,
      legend:<><Key color={blue}>切线估计</Key><Key>真实值</Key></>,
      caption:r`$\sqrt{${f(x)}}\approx ${f(y,7)}$`,
      note:r`按 $2+h/4$ 估算得 $${f(s,6)}$，比真值多约 $${f(s-y,8)}$。`+(h?'把增量减半，看看误差是否缩小得更快。':'这里就是展开点，误差消失。')
    }
  }),
  'derivative-rules':scene('乘积展开时，右上角的小块去哪了',range('输入增量 h',.01,1,.6,.01),h=>{
    const x=189+56*h,y=160-60-60*h
    return {
      desc:'矩形长三宽一，边长分别增加 h 和两倍 h，右上角的小矩形是二次的小量。',
      plot:<>
        <rect x={21} y={100} width={168} height={60} fill={muted} opacity=".18"/>
        <rect x={21} y={y} width={168} height={100-y} fill={green} opacity=".45"/>
        <rect x={189} y={100} width={x-189} height={60} fill={blue} opacity=".46"/>
        <rect x={189} y={y} width={x-189} height={100-y} fill={gold} opacity=".85"/>
        <Label at={[105,135]}>原面积 3</Label>
        <Label at={[105,26]} color={green}>长条　6h</Label>
        <Label at={[256,139]} color={blue} anchor="start">短条 h</Label>
        <Label at={[276,26]} color={gold}>角块 2h²</Label>
        <Guideline pts={[[276,32],[276,y],[x,y]]} color={gold}/>
        <Label at={[168,188]}>长增加 h，宽增加 2h</Label>
      </>,
      caption:r`$\Delta(uv)/h=7+${f(2*h)}$`,
      note:r`取 $u=3,v=1$。两条色带合计 $7h$，角块面积为 $2h^2$。除以 $h$ 后，角块只剩 $2h$，缩小步长它就会消失。`
    }
  }),
  chain:scene('半径变得更快，面积会怎样',[range('当前半径 r',1,3,2,.25),range('半径每秒的变化率',-1,1,.5,.1)],(a,v)=>{
    const b=a+.5*v,m=2*pi*a*v,delta=pi*(b*b-a*a)
    return {
      desc:'当前圆和按当前速度保持半秒后的圆，二者之间为增加或减少的面积。',
      plot:<>
        <circle cx={168} cy={97} r={23*Math.max(a,b)} fill={v>0?green:gold} fillOpacity=".27"/>
        <circle cx={168} cy={97} r={23*Math.min(a,b)} fill="var(--plot-bg)"/>
        <circle cx={168} cy={97} r={23*a} fill="none" stroke={blue} strokeWidth={2.2}/>
        <circle cx={168} cy={97} r={23*b} fill="none" stroke={v<0?gold:green} strokeDasharray="4 2" strokeWidth={2}/>
        <Stroke pts={[[168,97],[168+23*a,97]]} color={blue}/>
        <Point xy={[168,97]}/><Label at={[168,199]}>半秒内面积变化约 {f(delta,4)}</Label>
      </>,
      legend:<><Key color={blue}>当前圆</Key><Key color={v<0?gold:green} dash>半秒后</Key></>,
      caption:r`$dA/dt=2\pi r r'\approx ${f(m)}$`,
      note:r`半径保持当前速度半秒后为 $${f(b)}$。按瞬时面积变化率估计，面积应改变 $${f(m/2,4)}$。与图中精算值的差来自半径增量的平方项。`
    }
  }),
  'inverse-derivative':scene('把切线关于对角线翻过去',range('原输入 a',-1.2,1.2,.8,.05),a=>{
    const p=plane(-1.95,1.95,-1.95,1.95,true),b=a**3,m=3*a*a
    return {
      desc:'三次函数和反函数关于 y 等于 x 对称，输入输出交换后两条对应的切线也对称。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <Guideline pts={[p.at(-2,-2),p.at(2,2)]}/>
        <Stroke pts={p.graph(x=>x**3)}/>
        <Stroke pts={trace(150,t=>{const u=2.6*t-1.3;return p.at(u**3,u)})} color={blue}/>
        <Tangent p={p} x={a} y={b} m={m} dash width={1.5}/>
        <Tangent p={p} x={b} y={a} m={m?1/m:Infinity} dash color={blue} width={1.5}/>
        <Point xy={p.at(a,b)}/><Point xy={p.at(b,a)} color={blue}/>
      </Chart>,
      legend:<><Key>立方</Key><Key color={blue}>立方根</Key></>,
      caption:m?r`$f'(a)=${f(m,4)}$，$g'(b)\approx${f(1/m)}$`:'原斜率为零，反函数在此没有有限导数',
      note:r`原函数把 $${f(a)}$ 送到 $${f(b,6)}$，反函数从后一个数出发。`+(m?'保持两个切点互为镜像，它们的斜率乘积为 1。':'水平线翻过去就是竖直线。')
    }
  }),
  parametric:scene('对时间求导后，别漏掉横向速度',range('参数 t',-1.4,1.4,.8,.05),t=>{
    const p=plane(-.05,2.1,-3,3),x=t*t,y=t**3
    return {
      desc:'参数曲线 x 等于 t 的平方，y 等于 t 的立方。两个分支在原点形成尖点。',
      plot:<Chart p={p} x={[0,1,2]} y={[-2,-1,1,2]}>
        <Stroke pts={trace(160,s=>{const u=3*s-1.5;return p.at(u*u,u**3)})}/>
        {t!==0&&<Tangent p={p} x={x} y={y} m={1.5*t} color={gold}/>}
        <Point xy={p.at(x,y)} color={gold}/>
      </Chart>,
      caption:t?r`$\dfrac{d^2y}{dx^2}=\dfrac{1.5}{${f(2*t)}}\approx ${f(.75/t)}$`:'此时两个速度分量都为零',
      note:t?r`斜率为 $3t/2=${f(1.5*t)}$。它对 $t$ 的导数为 1.5，再除以 $dx/dt=2t$，才是对横坐标的变化率。`:'速度比成为 0/0。左右两支的割线均趋于水平，但原点附近不是单值的 y(x)，须分支讨论。'
    }
  }),
  'log-diff':scene('底数和指数在互相抵消吗',range('输入 x',.05,2,1,.01),x=>{
    const a=Math.log(x),m=a+1,p=plane(0,2,0,4.2),b=x**x
    return {
      desc:'幂指函数在 e 的负一次方处达到最低，橙色切线先向下再向上。',
      point:p.readX,
      plot:<Chart p={p} x={[0,.5,1,1.5,2]} y={[1,2,3,4]}>
        <Stroke pts={p.graph(t=>t**t,.001,2)}/><Point xy={p.at(0,1)} open/>
        <Guideline pts={[p.at(1/Math.E,0),p.at(1/Math.E,Math.exp(-1/Math.E))]}/>
        <Tangent p={p} x={x} y={b} m={b*m} color={gold}/><Point xy={p.at(x,b)} color={gold}/>
      </Chart>,
      caption:r`$y'=x^x(\ln x+1)\approx ${f(b*m,5)}$`,
      note:r`对 $y'/y$，指数变化贡献 $\ln x\approx ${f(a,4)}$，底数变化贡献 1。两者在 $x=1/e\approx 0.3679$ 完全抵消，此时切线水平。`
    }
  }),
  higher:scene('把 n 次求导分给两个因子',range('总阶数 n',1,10,4),n=>{
    const keep=Math.min(n,2)
    return {
      board:<Table columns={['落在 x² 上','选法','留下的项']} rows={[...seq(keep+1).map(k=>[k,binom(n,k),[r`$x^2 e^x$`,r`$${2*n}x e^x$`,r`$${n*(n-1)}e^x$`][k]]),...(n>2?[['至少 3 次',2**n-1-n-binom(n,2),'0']]:[])]} active={keep}/>,
      caption:r`$(x^2 e^x)^{(${n})}=(x^2+${2*n}x${n>1?'+'+n*(n-1):''})e^x$`,
      note:r`总共 $2^{${n}}=${2**n}$ 条路径。对多项式求两次导数会留下因子 2，所以这类贡献是 $2\binom n2e^x$。超过两次就归零。`
    }
  }),
  coefficient:scene('哪一项能留到最后',range('求导阶数 n',0,10,5),n=>{
    const k=n-3,b=Math.max(0,k)
    return {
      board:<Steps lines={[
        ['已有次数',r`$x^3e^x=x^3(1+x+x^2/2!+\cdots)$`],
        ['还缺次数',r`$${n}-3=${k}$`],
        ['取系数',k<0?'没有负次幂，系数为 0':r`从 $e^x$ 取 $x^{${b}}/${b}!$`],
        ['乘回阶乘',k<0?'结果为 0':r`$${n}!/${b}!=${factorial(n)/factorial(b)}$`]
      ]} active={k<0?2:3}/>,
      caption:r`$f^{(${n})}(0)=${k<0?0:factorial(n)/factorial(b)}$`,
      note:k<0?'函数带有三次因子，直到二阶导数为止，在零点全部取零。':'低于目标次数的项被求光，高于目标次数的项代零后消失。留下的系数还需乘总阶数的阶乘。'
    }
  }),

} satisfies Collection
