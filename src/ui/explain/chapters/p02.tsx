import {scene,range,modes,r,f,plane,Chart,Stroke,Guideline,Point,gold,green,blue,Key,Table,seq,binom,Label,muted,type Collection} from '../model'

import {Bars,binomial,choose,poisson,Bell,normalCDF} from '../probability'
export const examples={
  cdf:scene('门槛恰好经过跳点，算进哪一边',range('门槛 x',-1,3,0,.05),x=>{
    const p=plane(-1,3,-.1,1.15),v=x<0?0:x<2?.3:1,prior=x<=0?0:x<=2?.3:1
    return {
      desc:'分布函数在零和二处跳跃，每段左端实心，右端空心。选取门槛查看累计概率。',
      point:p.readX,
      plot:<Chart p={p} x={[-1,0,1,2,3]} y={[0,.3,1]} names={['x','F']}>
        {[[-1,0,0],[0,2,.3],[2,3,1]].map(([a,b,h])=><g key={a}>
          <Stroke pts={[p.at(a,h),p.at(b,h)]}/>
          {a>=0&&<Point xy={p.at(a,h)} r={5}/>}{b!==3&&<Point xy={p.at(b,h)} open r={5}/>}
        </g>)}
        <Guideline pts={[p.at(x,-.1),p.at(x,1.12)]} color={gold}/><Point xy={p.at(x,v)} color={gold}/>
      </Chart>,
      caption:r`$F(x)=${v}$，$P(X=x)=${f(v-prior)}$`,
      note:r`$P(X<x)=${prior}$。右连续的分布函数在跳点取台阶较高的一侧。把门槛调到 0 或 2，比较严格小于和小于等于的结果。`
    }
  }),
  pmf:scene('不同的输入得到同一个值时，要合并概率',modes('随机变量',['正面数 X','离 1 的距离','是否出现正面']),i=>{
    const data=[0,1,1,2].map(k=>[k,Math.abs(k-1),Number(k>0)][i])
    const counts=[0,1,2].map(v=>data.filter(x=>x===v).length)
    return {
      board:<Table columns={['结果','正面数','新变量','概率']} rows={['反反','反正','正反','正正'].map((v,k)=>[v,[0,1,1,2][k],data[k],'1/4'])} em={2}/>,
      caption:'概率分配为 '+counts.map((n,k)=>n?k+' 取 '+n+'/4':'').filter(Boolean).join('，'),
      note:'每一行是一次等可能的有序结果。按新变量的取值把行归组，再累加组内概率。'+(i===1?'原来 0 和 2 两种输入都变成 1。':'概率总和应为 1。')
    }
  }),
  density:scene('密度能超过 1，概率为什么不会',[range('支撑区间长度 L',.1,1,.25,.05),range('从左取到 x',0,1,.15,.05)],(l,x)=>{
    const p=plane(0,1,0,10.5),h=1/l,u=Math.min(l,x)
    return {
      desc:'在零到 L 上均匀分布，矩形越窄越高，但面积保持一。橙色为左侧已累计的概率。',
      plot:<Chart p={p} x={[0,.25,.5,.75,1]} y={[1,4,7,10]} names={['x','密度']}>
        <rect x={p.X(0)} y={p.Y(h)} width={p.X(l)-p.X(0)} height={p.Y(0)-p.Y(h)} fill={green} fillOpacity=".18" stroke={green}/>
        <rect x={p.X(0)} y={p.Y(h)} width={p.X(u)-p.X(0)} height={p.Y(0)-p.Y(h)} fill={gold} opacity=".58"/>
        <Guideline pts={[p.at(x,0),p.at(x,10)]} color={gold}/>
      </Chart>,
      caption:r`密度高约 $${f(h)}$，$P(X\le x)\approx ${f(u/l,4)}$`,
      note:r`总面积 $L\cdot(1/L)=1$。`+(x>l?'超过右端后，门槛再移动也不会增加概率。':'概率取决于覆盖的面积，连续型变量取单点的概率仍然是零。')
    }
  }),
  binomial:scene('指定顺序与只问次数，差了多少种排法',[range('单次成功概率 p',.05,.95,.5,.05),range('成功次数 k',0,5,3)],(p,k)=>{
    const v=seq(6).map(j=>binomial(5,p,j)),order=p**k*(1-p)**(5-k)
    return {
      desc:'五次独立试验的成功次数分布，橙柱为选中的次数。',
      plot:<Bars values={v} active={k}/>,
      caption:r`$P(X=${k})\approx ${f(v[k],7)}$`,
      note:r`特定顺序的概率约为 $${f(order,8)}$。只管次数时，要算进从 5 个位置中选 ${k} 个的全部 $\binom5${k}=${binom(5,k)}$ 种排法。`
    }
  }),
  'geometric-dist':scene('同一次成功，两种计数从哪里开始',[range('单次成功概率 p',.1,.9,.4,.05),range('首次成功的轮次 k',1,10,4)],(a,k)=>{
    const v=(j:number)=>(1-a)**(j-1)*a
    return {
      desc:'第一次成功出现在不同轮次的概率，橙色为选中轮次。这里只画前十次。',
      plot:<Bars values={seq(10,1).map(v)} active={k} first={1}/>,
      caption:r`第一次成功在第 ${k} 次，概率约 $${f(v(k),10)}$`,
      note:r`前面正好失败 ${k-1} 次，唯一排法的概率为 $(1-p)^{${k-1}}p$。若 X 统计成功前的失败数，同一事件应写 $X=${k-1}$。图外的尾概率为 $(1-p)^{10}$。`
    }
  }),
  hypergeom:scene('放回去和不放回去，哪种更容易全红',[range('十个球中红球数',1,9,4),range('三次中取到的红球数 k',0,3,2)],(m,k)=>{
    const v=seq(4).map(j=>choose(m,j)*choose(10-m,3-j)/120),b=seq(4).map(j=>binomial(3,m/10,j))
    return {
      desc:'比较抽取三球时超几何概率与放回抽样的二项概率，橙色标出所选的不放回事件。',
      plot:<Bars values={v} active={k} other={b}/>,
      legend:<><Key>不放回</Key><Key color={blue}>放回</Key><Key color={gold}>所选事件</Key></>,
      caption:r`不放回约 $${f(v[k],5)}$，放回约 $${f(b[k],5)}$`,
      note:r`不放回共 $\binom{10}3=120$ 种取法，符合条件的有 $${choose(m,k)}\times${choose(10-m,3-k)}$ 种。`+(v[k]?'放回后每次又有相同的成功率。':'所需颜色的球不够多，不放回时这个事件不可能发生。')
    }
  }),
  poisson:scene('保持期望不变，把成功分散到更多次试验',[range('试验次数 n',5,100,10,5),range('平均成功次数 λ',.5,4,2,.5)],(n,a)=>{
    const v=seq(12).map(k=>binomial(n,a/n,k)),b=seq(12).map(k=>poisson(a,k))
    return {
      desc:'前十二个取值的二项概率与泊松概率对照。试验次数增加时，保持平均成功次数不变。',
      plot:<Bars values={v} other={b}/>,
      legend:<><Key>二项</Key><Key color={blue}>泊松</Key></>,
      caption:r`零次成功的概率约 $${f(v[0],6)}$，极限约 $${f(b[0],6)}$`,
      note:r`单次概率 $p=\lambda/n\approx ${f(a/n,5)}$。增大 n 时，$(1-\lambda/n)^n$ 逼近 $e^{-\lambda}$。图中只比较 0 到 11 次，右侧尾部未画出。`
    }
  }),
  'uniform-dist':scene('先截掉取值区间外的部分',[range('目标区间的左端点 a',-2,9,1,.25),range('目标区间宽度',.5,6,4,.25)],(a,l)=>{
    const b=a+l,u=Math.max(2,a),v=Math.min(8,b),len=Math.max(0,v-u),X=(x:number)=>38+(x+2)*15
    return {
      desc:'比较固定的均匀分布区间和移动的目标区间，第三行只取它们重叠的部分。',
      plot:<>
        {[[2,8,49],[a,b,101],[u,v,153]].map(([x,y,t],i)=><g key={i}>
          <Label at={[9,t-17]} anchor="start">{['均匀分布','目标区间','实际交集'][i]}</Label>
          <Stroke pts={[[X(-2),t],[X(15),t]]} width={1} color={muted}/>
          {x<y&&<Stroke pts={[[X(x),t],[X(y),t]]} width={7} color={[green,blue,gold][i]}/>}
        </g>)}
        {[2,8].map(k=><g key={k}><Guideline pts={[[X(k),49],[X(k),173]]}/><Label at={[X(k),189]}>{k}</Label></g>)}
      </>,
      caption:r`$P(${f(a)}<X<${f(b)})\approx ${f(len/6,5)}$`,
      note:r`支撑区间为 $(2,8)$，长度 6。重叠部分长度为 $${f(len)}$。`+(len===0?'即使两个端点碰到一起，单个点也不贡献概率。':'只将这段长度除以 6，落在外面的部分不计入。')
    }
  }),
  exponential:scene('已经等了多久，会改变剩下的等待吗',[range('已等时间 s',0,4,2,.1),range('还要再等 t',0,3,1,.1)],(s,t)=>{
    const p=plane(0,7,0,1.05),v=(x:number)=>Math.exp(-.6*x)
    return {
      desc:'指数分布的生存函数，两个橙点纵坐标之比只取决于两点的时间差。',
      plot:<Chart p={p} x={seq(8)} y={[.5,1]} names={['t','生存概率']}>
        <Stroke pts={p.graph(v)}/>
        {[s,s+t].map((k,j)=><g key={j}>
          <Guideline pts={[p.at(k,0),p.at(k,v(k)),p.at(0,v(k))]}/>
          <Point xy={p.at(k,v(k))} color={gold}/>
        </g>)}
      </Chart>,
      caption:r`$P(T>s+t\mid T>s)\approx ${f(v(t),5)}$`,
      note:r`速率为 0.6。把后一点的高度 $${f(v(s+t),5)}$ 除以前一点的高度 $${f(v(s),5)}$，商就是 $e^{-0.6t}$。只移动 s，看看这个商。`
    }
  }),
  normal:scene('同样的分数，在两组中位置相同吗',[range('分数 x',55,85,80),modes('选择总体',['均值 70，标准差 5','均值 60，标准差 20'])],(x,i)=>{
    const z=(x-(i?60:70))/(i?20:5)
    return {
      desc:'标准化后在正态曲线上标出当前分数，左侧阴影表示不超过该分数的概率。',
      plot:<Bell shade={[[-4,z]]} marks={[z]}/>,
      caption:r`$z=${f(z)}$，$\Phi(z)\approx ${f(normalCDF(z),6)}$`,
      note:'同一原分数先减去所在组的均值，再用该组的标准差作单位。图只画出正负 4 个标准差以内的部分，数值包含左侧尾部。'
    }
  }),
  'transform-dist':scene('平方以后，别漏掉负根这一侧',range('门槛 y',0,1,.36,.01),y=>{
    const p=plane(-1,1,0,1.1),a=Math.sqrt(y)
    return {
      desc:'在负一到一均匀取点，抛物线在门槛高度以下的部分，对应横轴上正负根之间的区间。',
      plot:<Chart p={p} x={[-1,-.5,0,.5,1]} y={[.5,1]}>
        <Stroke pts={p.graph(x=>x*x)}/>
        <Stroke pts={[p.at(-1,y),p.at(1,y)]} color={blue} dash/>
        <Guideline pts={[p.at(-a,0),p.at(-a,y),p.at(a,y),p.at(a,0)]}/>
        <Stroke pts={[p.at(-a,0),p.at(a,0)]} color={gold} width={5}/>
        <Point xy={p.at(-a,y)} color={gold}/><Point xy={p.at(a,y)} color={gold}/>
      </Chart>,
      point:(_,t)=>p.readY(t),
      caption:r`$P(X^2\le ${f(y)})\approx ${f(a,6)}$`,
      note:r`橙线从约 $${f(-a)}$ 到 $${f(a)}$。整段长 2，概率是长度之比。若只保留正根一边，除零点这个特例外会少算一半。`
    }
  }),
} satisfies Collection
