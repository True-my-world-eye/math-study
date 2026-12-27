import {scene,range,modes,Table,sum,f,r,seq,blue,green,gold,muted,Guideline,Label,Chart,plane,Stroke,Point,Key,pi,type Collection} from '../model'

export const examples={
  'binomial-series':scene('二项式系数何时为零',[modes('指数 α',['三次方','平方根','倒数'],1),range('展开阶数 n',1,8,3)],(i,n)=>{
    const a=[3,.5,-1][i],c=[1]
    for(let k=1;k<=n;k++)c.push(c[k-1]*(a-k+1)/k)
    const x=.6,v=sum(c.map((u,k)=>u*x**k))
    return {
      board:<Table columns={['k','因子','系数','该项的值']} active={n} rows={c.map((u,k)=>[k,k?r`$\dfrac{${f(a-k+1)}}{${k}}$`:'初值',f(u,6),f(u*x**k,6)])}/>,
      caption:r`$S_{${n}}(0.6)\approx ${f(v,6)}$，真值约为 $${f((1+x)**a,6)}$`,
      note:r`取 $x=0.6$。从 $c_0=1$ 开始，每次乘 $(\alpha-k+1)/k$。`+['第 4 步乘零，往后全是零，在任意实数处都是有限展开。','分子越过零却没有等于零，后面的项仍会影响和。','每一项都乘上负一，得到交错的几何级数。'][i]
    }
  }),
  series:scene('每次只加剩余容量的一半',range('加水次数 n',1,14,4),n=>{
    const amount=1-2**-n
    return {
      desc:'容量为一升的杯子，交替的颜色表示每次加入的水层。越接近杯口，每层越薄。',
      plot:<>
        {seq(n,1).map(k=><rect key={k} x={93} y={24+154*2**-k} width={134} height={154*2**-k} fill={k===n?gold:k%2?blue:green} opacity={k===n?.94:.55}/>)}
        <path d="M93 16V178H227V16" fill="none" stroke={muted} strokeWidth={2.5}/>
        <Guideline pts={[[81,24],[248,24]]}/>
        <Label at={[268,28]}>1 L</Label>
        <Label at={[160,143]}>1/2</Label>
        {n>1&&<Label at={[160,86]}>1/4</Label>}
        <Label at={[160,198]}>还差 {f(1-amount,7)} 升</Label>
      </>,
      caption:r`$S_{${n}}=1-2^{-${n}}\approx ${f(amount,7)}$`,
      note:r`第 $${n}$ 次加了 $1/${2**n}$ 升，剩余空隙也恰好这么多。即使图上已看不出空隙，有限次后仍达不到 1 升。`
    }
  }),
  geometric:scene('尾项消失，才可以把有限和变为无穷和',[range('公比 q',-1.2,1.2,.75,.05),range('最高次 n',1,16,8)],(q,n)=>{
    const values=seq(17).map(k=>q===1?k+1:(1-q**(k+1))/(1-q)),inside=Math.abs(q)<1
    const p=plane(0,16,Math.min(0,...values)-.1,Math.max(1.2,...values,inside?1/(1-q):0)+.2)
    return {
      desc:'随项数变化的几何级数部分和，负公比时依次观察振幅缩小、不变或增大。',
      plot:<Chart p={p} x={[0,4,8,12,16]} names={['n','部分和']}>
        {inside&&<Guideline pts={[p.at(0,1/(1-q)),p.at(16,1/(1-q))]} color={blue}/>}
        <Stroke pts={values.map((y,k)=>p.at(k,y))}/>
        <Point xy={p.at(n,values[n])} color={gold} r={5}/>
      </Chart>,
      caption:r`$1+q+\cdots+q^{${n}}\approx ${f(values[n],5)}$`,
      note:r`余下的幂 $q^{${n+1}}\approx${f(q**(n+1),5)}$。`+(inside?r`它最终消失，和趋于 $1/(1-q)\approx ${f(1/(1-q),5)}$。`:q===1?'此时不能除以 1−q，每次相加都多 1。':'幂不趋于零，不能使用无穷和公式。')
    }
  }),
  'series-compare':scene('放大证明收敛，缩小证明发散',[modes('目标通项',['1/(n² + 5n)','1/(n + 5)']),range('部分和的项数',1,36,12)],(i,n)=>{
    const add=(a:number[])=>{let u=0;return a.map(x=>u+=x)}
    const a=add(seq(36,1).map(j=>1/(i?j+5:j*j+5*j)))
    const b=add(seq(36,1).map(j=>1/(i?6*j:j*j)))
    const p=plane(1,36,0,i?2.3:1.72),pts=(xs:number[])=>xs.map((t,j)=>p.at(j+1,t))
    return {
      desc:'目标级数和比较级数的部分和。绿色为目标，虚线为方向正确的比较对象。',
      plot:<Chart p={p} x={[1,10,20,30]} y={[.5,1,1.5]} names={['n','部分和']}>
        <Stroke pts={pts(a)}/><Stroke pts={pts(b)} color={blue} dash/>
        <Point xy={p.at(n,a[n-1])}/><Point xy={p.at(n,b[n-1])} color={blue}/>
      </Chart>,
      caption:r`$${f(a[n-1],5)}${i?'\\ge':'<'}${f(b[n-1],5)}$`,
      note:i?r`$n+5\le6n$，原通项至少为 $1/(6n)$。蓝色的调和级数倍数已经发散，绿线也不可能有界。`:r`每一项都不超过 $1/n^2$。蓝色的平方倒数级数收敛，绿色正项部分和递增且有上界。`
    }
  }),
  'ratio-root':scene('比值趋于 1 时，收敛性还确定吗',[modes('通项',['0.8ⁿ','1/n','1/n²']),range('选择下标 n',1,80,12)],(i,n)=>{
    const row=(k:number)=>{
      const t=i?1/k**i:.8**k
      return [k,f(i?(k/(k+1))**i:.8,6),f(t**(1/k),6)]
    }
    return {
      board:<Table columns={['n','相邻项比值','n 次方根']} rows={[n,2*n,10*n,100*n].map(row)} active={0}/>,
      caption:i?'两种判别量都趋于 1':'两个判别量都是 0.8',
      note:i?('此处'+(i===1?'是发散的调和级数':'是收敛的平方倒数级数')+'。虽然每个有限下标的相邻项比值都小于 1，却找不到一个严格小于 1 的固定上界控制整个尾部。'):'比值从一开始就小于 0.9，能用收敛的几何级数控制尾部。试换两个幂次，观察临界值。'
    }
  }),
  alternating:scene('奇偶部分和怎样把真值夹住',range('保留到第 n 项',1,34,8),n=>{
    const p=plane(1,34,.46,1.04),S=seq(35,1).map(k=>sum(seq(k,1).map(j=>(-1)**(j-1)/j)))
    return {
      desc:'交错调和级数的奇数部分和从上面下降，偶数部分和从下面上升。',
      plot:<Chart p={p} x={[1,8,16,24,32]} y={[.5,.7,.9]} names={['n','部分和']}>
        <Guideline pts={[p.at(1,Math.LN2),p.at(34,Math.LN2)]}/>
        {[0,1].map(i=><Stroke key={i} pts={seq(17).map(k=>p.at(2*k+i+1,S[2*k+i]))} color={i?blue:green}/>)}
        <Point xy={p.at(n,S[n-1])} color={gold} r={5}/>
      </Chart>,
      caption:r`$|S_n-\ln 2|\approx ${f(Math.abs(S[n-1]-Math.LN2),6)}$`,
      note:r`$S_{${n}}\approx ${f(S[n-1],6)}$ 比真值偏${n%2?'大':'小'}，下一个部分和会落在另一侧。两者相距 $1/${n+1}$，这个距离就是简单的误差上界。`
    }
  }),
  'function-series':scene('固定 x 趋近与移动 x 有何区别',[range('部分和项数 N',1,100,6),modes('取样位置',['固定 0.8','随 N 移动','端点 1'])],(n,i)=>{
    const x=[.8,.5**(1/n),1][i],p=plane(0,1,0,1.1)
    return {
      desc:'蓝色为逐点极限，绿色为部分和一减 x 的 N 次方。端点始终等于零。',
      plot:<Chart p={p} x={[0,.5,.8,1]} y={[.5,1]}>
        <Stroke pts={[p.at(0,1),p.at(1,1)]} color={blue} dash/>
        <Point xy={p.at(1,1)} open color={blue}/><Point xy={p.at(1,0)} color={blue}/>
        <Stroke pts={p.graph(t=>1-t**n,0,1,300)}/><Point xy={p.at(x,1-x**n)} color={gold}/>
      </Chart>,
      caption:r`$x\approx ${f(x,5)}$，$S_N\approx ${f(1-x**n,6)}$`,
      note:[r`固定 $x=0.8$，$x^N$ 趋于零，所以部分和趋于 1。`,r`每次取 $x=2^{-1/N}<1$。它越靠近 1，部分和仍只有一半，说明误差不能同时在全区间变小。`,r`在 $x=1$，每个差 $x^{n-1}-x^n$ 都等于零，极限也为零。`][i]
    }
  }),
  radius:scene('把两个端点单独拿出来试',range('取值 x',.5,3.5,1,.05),x=>{
    const u=x-2,a=Math.abs(u)
    return {
      desc:'以二为中心的区间，左端点一取到，右端点三取不到。标出当前考察位置。',
      plot:<>
        <Stroke pts={[[18,103],[318,103]]} color={muted}/>
        <Stroke pts={[[68,103],[268,103]]} width={6}/>
        <Point xy={[68,103]} r={6}/><Point xy={[268,103]} r={6} open/>
        {[1,2,3].map(k=><Label key={k} at={[100*k-32,129]}>{k}</Label>)}
        <Label at={[68,162]} color={green}>条件收敛</Label><Label at={[268,162]}>发散</Label>
        <Guideline pts={[[x*100-32,67],[x*100-32,103]]} color={gold}/>
        <Point xy={[x*100-32,103]} color={gold}/>
        <Label at={[Math.min(300,Math.max(36,x*100-32)),55]} color={gold}>x = {f(x)}</Label>
      </>,
      point:t=>(t+32)/100,
      caption:r`$|x-2|=${f(a)}$，${a<1?'绝对收敛':x===1?'条件收敛':'发散'}`,
      note:r`通项为 $(x-2)^n/n$。`+(a<1?x===2?'中心处所有项都是零。':'比值极限严格小于一。':x===1?'换成交错调和级数，收敛但绝对值级数发散。':x===3?'代入后是调和级数。端点需要单独判断。':'指数增长快过分母中的 n，通项不趋于零。')
    }
  }),
  'power-sum':scene('求导后再积分，常数从哪儿来',[range('代入 x',-.9,.9,.6,.05),range('保留项数 n',1,40,6)],(x,n)=>{
    const p=plane(-.95,.95,-.85,3.05),v=(t:number)=>sum(seq(n,1).map(j=>t**j/j)),s=(t:number)=>-Math.log1p(-t)
    return {
      desc:'逐项求和的多项式与负对数函数对比，x 等于零时两者都经过原点。',
      plot:<Chart p={p} x={[-.9,0,.9]} y={[0,1,2,3]}>
        <Stroke pts={p.graph(s)} color={blue} dash/>
        <Stroke pts={p.graph(v)}/><Point xy={p.at(x,v(x))} color={gold}/>
      </Chart>,
      point:p.readX,
      caption:r`部分和约 $${f(v(x),6)}$，和约 $${f(s(x),6)}$`,
      note:r`对 $\sum x^n/n$ 求导得 $1/(1-x)$。积回得到 $-\ln(1-x)+C$，再看 $S(0)=0$，才定下 $C=0$。`
    }
  }),
  maclaurin:scene('同一串几何级数，积分后端点变了吗',[modes('目标函数',['1/(1+x²)','arctan x']),range('取 x',0,1,1,.05)],(i,x)=>{
    const sn=(n:number)=>sum(seq(n).map(k=>(-1)**k*x**(2*k+i)/(i?2*k+1:1)))
    return {
      board:<Table columns={['项数','部分和','实际函数值']} rows={[1,2,5,10,25,60].map(n=>[n,f(sn(n),6),f(i?Math.atan(x):1/(1+x*x),6)])}/>,
      caption:x===1?i?'端点交错收敛，和为 π/4':'端点在 0 和 1 之间反复跳动':'区间内部的展开收敛',
      note:i?r`在 $|x|<1$ 内逐项积分，项变为 $(-1)^kx^{2k+1}/(2k+1)$。端点再用交错级数判别和端点连续性。`:r`代入 $u=-x^2$，得到 $1-x^2+x^4-\cdots$。在 $x=1$ 处，原函数虽有定义，级数却没有和。`
    }
  }),
  'taylor-series':scene('各阶导数全为零，函数就恒为零吗',range('正数 x',.1,1.5,.6,.025),x=>{
    const p=plane(-1.6,1.6,-.13,.85),v=(t:number)=>t===0?0:Math.exp(-1/(t*t))
    const log=-1/(x*x*Math.LN10),e=Math.floor(log)
    return {
      desc:'无穷阶光滑的平坦函数与恒零的泰勒多项式，原点附近两者接近却不重合。',
      plot:<Chart p={p} x={[-1,0,1]} y={[.4,.8]}>
        <Stroke pts={p.graph(v)}/><Stroke pts={p.graph(()=>0)} color={blue} dash/>
        <Stroke pts={[p.at(x,0),p.at(x,v(x))]} color={gold}/>
        <Point xy={p.at(x,v(x))} color={gold}/>
      </Chart>,
      caption:r`$f(${f(x)})\approx ${f(10**(log-e),5)}\times10^{${e}}$`,
      note:r`零点的各阶导数都为零，泰勒多项式永远是虚线。固定任意非零 $x$，余项仍等于正数 $e^{-1/x^2}$，无法随展开阶数趋于零。`
    }
  }),
  fourier:scene('同一段直线向左怎样延拓',[modes('延拓方式',['奇延拓','偶延拓']),range('正半轴位置 t',.05,.95,.35,.05)],(i,t)=>{
    const p=plane(-2.1,2.1,-1.2,1.2),v=(x:number)=>i?Math.abs(x):x
    return {
      desc:'在零到一给出直线，将负半边补成奇函数或偶函数，再按二为周期重复。',
      plot:<Chart p={p} x={[-2,-1,0,1,2]} y={[-1,1]}>
        {[-2,0,2].map(k=><g key={k}>
          <Stroke pts={p.graph(x=>v(x-k),k-1,k)} color={blue} dash={k!==0}/>
          <Stroke pts={p.graph(x=>v(x-k),k,k+1)} dash={k!==0}/>
        </g>)}
        {[-1,1].map(k=><g key={k}><Point xy={p.at(k,1)} open={!i}/>{!i&&<Point xy={p.at(k,-1)} open color={blue}/>}</g>)}
        <Point xy={p.at(t,t)} color={gold}/><Point xy={p.at(-t,v(-t))} color={gold}/>
      </Chart>,
      caption:r`$f(${f(-t)})=${f(v(-t))}$，$f(${f(t)})=${f(t)}$`,
      note:i?'关于纵轴反射。与正弦相乘后为奇函数，对称积分为零，展开只剩常数和余弦项。':'关于原点反射。与余弦相乘后为奇函数，所以只剩正弦项。开区间端点按左右极限另行处理。'
    }
  }),
  dirichlet:scene('锯齿波的跳点，级数取哪一边',[range('正弦项数 n',1,32,9),range('在 π 左侧的距离',0,1,0,.02)],(n,h)=>{
    const p=plane(0,2*pi,-4,4),s=(t:number)=>sum(seq(n,1).map(k=>2*(-1)**(k+1)*Math.sin(k*t)/k))
    return {
      desc:'周期锯齿波在圆周率处从正值跳到负值，正弦部分和在跳点本身都为零。',
      plot:<Chart p={p} y={[-3,0,3]}>
        <Stroke pts={[p.at(0,0),p.at(pi,pi)]} color={blue} dash/><Stroke pts={[p.at(pi,-pi),p.at(2*pi,0)]} color={blue} dash/>
        <Point xy={p.at(pi,pi)} color={blue} open/><Point xy={p.at(pi,-pi)} color={blue} open/>
        <Stroke pts={p.graph(s,0,2*pi,480)} width={1.85}/>
        <Point xy={p.at(pi-h,s(pi-h))} color={gold}/>
      </Chart>,
      legend:<><Key color={blue} dash>周期延拓</Key><Key>正弦部分和</Key></>,
      caption:r`$S_{${n}}(\pi-${f(h)})\approx ${f(s(pi-h),5)}$`,
      note:h===0?r`跳点两侧分别趋于 $\pi$ 和 $-\pi$，级数取平均值 0。每一项都含 $\sin(k\pi)$，这里甚至不必等待极限。`:r`取样点在连续处，级数趋于 $\pi-${f(h)}$。越靠近跳点，有限项的振荡越值得注意。`
    }
  }),
} satisfies Collection
