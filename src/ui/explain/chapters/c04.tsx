import {scene,range,modes,plane,Stroke,Chart,gold,Point,f,r,green,blue,Key,Tangent,Steps,angle,muted,pi,trace,type Collection} from '../model'

export const examples={
  'primitive-exists':scene('把目标斜率画成一条水平线',[range('目标斜率 m',.05,.95,.45,.05),modes('候选导函数',['有跳跃','连续变化'])],(m,smooth)=>{
    const p=plane(-1,1,-.15,1.15),{at,graph,readY}=p
    return {
      desc:'比较两种候选导函数与水平线的交点。阶梯函数跳过零和一之间的所有数。',
      point:(_,y)=>readY(y),
      plot:<Chart p={p} x={[-1,0,1]} y={[0,1]} names={['x','f']}>
        <Stroke pts={[at(-1,m),at(1,m)]} color={gold} dash/>
        {smooth?<><Stroke pts={graph(x=>(x+1)/2)}/><Point xy={at(2*m-1,m)} color={gold} r={5}/></>:<>
          <Stroke pts={[at(-1,0),at(0,0)]}/><Stroke pts={[at(0,1),at(1,1)]}/>
          <Point xy={at(0,0)} open/><Point xy={at(0,1)}/>
        </>}
      </Chart>,
      caption:smooth?r`$f(${f(2*m-1)})=${f(m)}$`:r`没有点满足 $f(x)=${f(m)}$`,
      note:smooth?r`此时 $f(x)=(x+1)/2$，可以直接找到原函数 $F(x)=(x+1)^2/4$。连续是原函数存在的充分条件。`:'移动虚线，任意一个被跳过的中间值都能否定这个候选。只改跳点处的取值，也填不满整个区间。'
    }
  }),
  primitive:scene('同一份速度，对应多少条位置曲线',[range('初始位置 C',-2,3,1,.25),range('时刻 t',0,2,1,.05)],(c,t)=>{
    const p=plane(0,2,-2.5,7.5),v=(x:number)=>x*x
    return {
      desc:'两条位置曲线始终竖直相差常数，同一时刻的切线平行。',
      plot:<Chart p={p} x={[0,1,2]} y={[-2,0,2,4,6]} names={['t','位置']}>
        <Stroke pts={p.graph(v)} color={blue}/><Stroke pts={p.graph(x=>v(x)+c)}/>
        {[0,c].map((z,i)=><g key={i}>
          <Tangent p={p} x={t} y={v(t)+z} m={2*t} color={i?green:blue} dash/>
          <Point xy={p.at(t,v(t)+z)} color={i?green:blue}/>
        </g>)}
      </Chart>,
      caption:r`两条切线的斜率都是 $2t=${f(2*t)}$`,
      note:r`蓝线 $s=t^2$，绿线 $s=t^2+C$。同一时刻分别位于 $${f(v(t),4)}$ 和 $${f(v(t)+c,4)}$。移动起点只会改变位置，不会改变速度。`
    }
  }),
  'integral-table':scene('配方后，换元会带走哪个系数',[range('配方后的常数 a²',1,6,2,1,a=>String(a*a)),range('平移量 b',1,5,2)],(a,b)=>{
    return {
      board:<Steps lines={[
        ['分母配方',r`$x^2+${2*b}x+${a*a+b*b}=(x+${b})^2+${a*a}$`],
        ['标准化',r`$u=(x+${b})/${a}$，$dx=${a===1?'':a}du$`],
        ['整理系数',r`$\dfrac{${a}}{${a*a}}\int\dfrac{du}{1+u^2}$`],
        ['还原',r`$${a>1?'\\tfrac1'+a:''}\arctan\!\dfrac{x+${b}}{${a}}+C$`]
      ]} active={2}/>,
      caption:r`分母提出 $${a*a}$，微分补回 $${a}$`,
      note:'只改变平移量，反正切前面的系数不动。再改平方项外的常数，看微分和分母怎样一起变。'
    }
  }),
  substitute:scene('把漏掉的系数用求导找回来',modes('原函数前的系数',['1','1/2','2']),i=>{
    const k=[1,.5,2][i],a=['','\\tfrac12','2'][i],b=k===.5?'':String(2*k)
    return {
      board:<Steps lines={[
        ['目标',r`$\int x\cos(x^2)\,dx$`],
        ['试取',r`$F(x)=${a}\sin(x^2)$`],
        ['链式求导',r`$F'(x)=${a||'1'}\cdot\cos(x^2)\cdot2x$`],
        ['合并',r`$F'(x)=${b}x\cos(x^2)$`]
      ]} active={3}/>,
      caption:k===.5?'求导后恰好回到原式':'求导后多出 '+2*k+' 倍的系数',
      note:r`换元 $u=x^2$ 时 $du=2x\,dx$。要替换的 $x\,dx$ 只占 $du$ 的一半。选好系数后，别忘记加积分常数。`
    }
  }),
  'substitute-two':scene('去绝对值前先看余弦的符号',range('换元角 t',-180,180,120,1,a=>a+'°'),a=>{
    const t=angle(a),s=Math.sin(t),c=Math.cos(t),p=plane(-1.2,1.2,-1.2,1.2,true)
    return {
      desc:'取单位圆上的正弦作横坐标，纵坐标为余弦。根式只能给出非负长度。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]} names={['x','']}>
        <Stroke pts={trace(100,v=>p.at(Math.cos(pi*v),Math.sin(pi*v)))}/>
        <Stroke pts={trace(100,v=>p.at(Math.cos(pi*v),-Math.sin(pi*v)))} color={muted} dash/>
        <Stroke pts={[p.at(0,0),p.at(s,c)]} color={blue}/>
        <Stroke pts={[p.at(s,0),p.at(s,Math.abs(c))]} color={gold} width={3}/>
        <Point xy={p.at(s,c)} color={blue}/><Point xy={p.at(s,Math.abs(c))} color={gold}/>
      </Chart>,
      legend:<><Key color={blue}>余弦坐标</Key><Key color={gold}>根式的值</Key></>,
      caption:r`$\sqrt{1-\sin^2 t}=|\cos t|\approx ${f(Math.abs(c))}$`,
      note:r`令 $x=\sin t$，当前 $\cos t\approx ${f(c)}$。`+(Math.abs(a)>90?'角度在通常的换元区间之外，直接写余弦会得到负值。':'在选定的主支内余弦非负，可以安全去掉绝对值。')
    }
  }),
  parts:scene('同一个乘积，换一边求导试试',modes('求导对象',['对 x 求导','对指数求导']),i=>{
    return {
      board:<Steps lines={[
        ['拆分',i?r`$u=e^x,\quad dv=x\,dx$`:r`$u=x,\quad dv=e^x dx$`],
        ['准备分部',i?r`$du=e^x dx,\quad v=x^2/2$`:r`$du=dx,\quad v=e^x$`],
        ['代入',i?r`$\frac{x^2}2e^x-\frac12\int x^2e^x dx$`:r`$xe^x-\int e^x dx$`]
      ]} active={2}/>,
      caption:i?'剩下的多项式从一次升到二次':'剩下的多项式从一次降到常数',
      note:i?'这条恒等式仍然成立，但右侧积分更难。选分部方法前先想一想，哪一项经过求导能更简单。':r`从 $\int xe^x dx$ 出发，指数积分后保持原形，右侧已经能直接积完，得到 $(x-1)e^x+C$。`
    }
  }),
  'cyclic-parts':scene('再分部一次，原积分为什么回来了',modes('推导位置',['第一次','第二次','移项']),i=>{
    const lines:[string,string][]=[
      ['设记号',r`$I=\int e^x\cos x\,dx$，$J=\int e^x\sin x\,dx$`],
      ['第一次',r`$I=e^x\cos x+J$`],
      ['第二次',r`$J=e^x\sin x-I$`],
      ['移项',r`$2I=e^x(\cos x+\sin x)$`]
    ]
    return {
      board:<Steps lines={lines.slice(0,i+2)} active={i+1}/>,
      caption:['余弦求导带负号，两负相消','正弦求导带正号，留下负的 I','解出 I，再补积分常数'][i],
      note:'各步暂略可以合并的加法常数。'+['接着仍对指数积分，才能在下一步还原原来的组合。','把最后一行代回第一步，右边有一个负的原积分。',r`$I=e^x(\cos x+\sin x)/2+C$。试求导，检查正弦项是否抵消。`][i]
    }
  }),
  rational:scene('按分母因式给分子留位置',modes('分母类型',['相异一次','重复一次','含二次项']),i=>{
    const partial=[r`$\dfrac A{x-1}+\dfrac B{x+1}$`,r`$\dfrac A{x-1}+\dfrac B{(x-1)^2}$`,r`$\dfrac A{x-1}+\dfrac{Bx+C}{x^2+1}$`]
    return {
      board:<Steps lines={[
        ['目标分母',['$(x-1)(x+1)$','$(x-1)^2$','$(x-1)(x^2+1)$'][i]],
        ['拆分形式',partial[i]],
        ['通分后分子',['$A(x+1)+B(x-1)$','$A(x-1)+B$','$A(x^2+1)+(Bx+C)(x-1)$'][i]]
      ]} active={1}/>,
      caption:r`需要 ${i===2?3:2} 个待定系数`,
      note:'先化为真分式。'+['设两个常数就能表示所有次数不超过一次的分子。','只写平方分母会遗漏一次分母的部分。两层都保留，才能覆盖一般分子。','实数上不可约的二次因式要给分子留到一次，否则通分后不一定能对齐每个系数。'][i]
    }
  }),
  'trig-integral':scene('从奇次幂里拆出一份微分',modes('幂次组合',['正弦三次','余弦三次','都是二次']),i=>{
    return {
      board:<Steps lines={[
        ['原被积式',[r`$\sin^3x\cos^2x$`,r`$\sin^2x\cos^3x$`,r`$\sin^2x\cos^2x$`][i]],
        ['拆出因子',[r`$(1-\cos^2x)\cos^2x\sin x$`,r`$(1-\sin^2x)\sin^2x\cos x$`,r`$\tfrac14\sin^2(2x)$`][i]],
        ['改写积分',[r`$-\int (u^2-u^4)\,du$`,r`$\int (u^2-u^4)\,du$`,r`$\tfrac18\int(1-\cos4x)\,dx$`][i]]
      ]} active={1}/>,
      caption:[r`$u=\cos x$，$du=-\sin x\,dx$`,r`$u=\sin x$，$du=\cos x\,dx$`,'两边都是偶次，用倍角公式降次'][i],
      note:i===2?'先把正弦和余弦凑成二倍角，再把平方化成常数和四倍角。':'保留恰好一次幂，剩余的偶数次幂可全部改成新变量的多项式。注意替换微分时的符号。'
    }
  }),
  radical:scene('试出能同时消掉两种根号的最小幂',range('换元 x = tⁿ 的 n',1,12,3),n=>{
    const exp=(j:number)=>n%j===0?String(n/j):n+'/'+j
    return {
      board:<Steps lines={[
        ['平方根',r`$\sqrt{x}=t^{${exp(2)}}$`],
        ['立方根',r`$\sqrt[3]{x}=t^{${exp(3)}}$`],
        ['微分',r`$dx=${n}t^{${n-1}}\,dt$`]
      ]}/>,
      caption:n===6?'最小公倍数是 6':n%6===0?'两种根号都消失了，还能再降幂':'仍有分数次幂',
      note:'取 $t>0$。要同时消掉二次和三次根号，n 必须同时是 2 和 3 的倍数。满足这一点后，尽量选较小的正整数，能减少后续多项式运算。'
    }
  }),
} satisfies Collection
