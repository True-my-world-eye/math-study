import {scene,range,modes,r,f,plane,Chart,Stroke,Point,blue,gold,green,Key,Guideline,Steps,Table,type Collection} from '../model'

import {pdf,normalQuantile,studentQuantile,chiQuantile} from '../probability'
export const examples={
  'mom-estimate':scene('样本均值能不能区分总体参数',[range('上界 θ',1,6,3,.25),modes('均匀总体',['从 0 到 θ','从 −θ 到 θ'])],(a,i)=>{
    const p=plane(-6,6,-.12,1.12),l=i?-a:0,h=1/(a-l),m=i?0:a/2
    return {
      desc:'比较两个均匀分布模型，右端改变时，第一个总体的均值随之变化，对称总体的均值始终是零。',
      plot:<Chart p={p} x={[-6,-3,0,3,6]} y={[0,.5,1]} names={['x','密度']}>
        <rect x={p.X(l)} y={p.Y(h)} width={p.X(a)-p.X(l)} height={p.Y(0)-p.Y(h)} fill={blue} fillOpacity=".21" stroke={blue}/>
        <Stroke pts={[p.at(m,0),p.at(m,h)]} color={gold} width={3}/>
        <Point xy={p.at(m,0)} color={gold}/>
      </Chart>,
      caption:r`$EX=${f(m)}$，$E(X^2)\approx ${f(a*a/3,5)}$`,
      note:i?r`一阶矩恒为零，无法反解上界。换成二阶矩，得到 $\hat\theta=\sqrt{3\overline{X^2}}$。`:r`一阶矩为 $\theta/2$。先从变化规律确认它能区分参数，再用样本均值替换，得到 $\hat\theta=2\bar X$。`
    }
  }),
  'mle-boundary':scene('先找似然不为零的参数范围',range('候选上界 θ',1,8,3,.05),a=>{
    const p=plane(1,8,0,.018),v=(t:number)=>t<4?0:1/t**3
    return {
      desc:'固定三个观测一、四、三。候选参数小于四时，均匀模型不包含最大观测，似然为零。允许取到四时，似然跃至最大。',
      point:p.readX,
      plot:<Chart p={p} x={[1,2,3,4,5,6,7,8]} names={['θ','似然']}>
        <Stroke pts={[p.at(1,0),p.at(4,0)]} color={blue}/>
        <Point xy={p.at(4,0)} open color={blue}/>
        <Stroke pts={p.graph(v,4,8)}/><Point xy={p.at(4,v(4))}/>
        <Guideline pts={[p.at(a,0),p.at(a,v(a))]}/><Point xy={p.at(a,v(a))} color={gold} r={5}/>
      </Chart>,
      caption:r`$L(${f(a)})\approx ${f(v(a),7)}$`,
      note:r`样本为 $1,4,3$，取含端点的密度约定。`+(a<4?'当前上界容不下 4，先把参数加大。':a===4?'恰好容纳全部样本，再增加参数只会让似然变小。':'在这个可行范围内，$\\theta^{-3}$ 递减。向左移动，直到边界。')
    }
  }),
  estimator:scene('都无偏，为什么更愿意用平均数',[range('样本量 n',1,36,9),range('总体标准差 σ',.5,3,1,.25)],(n,s)=>{
    const h=s/Math.sqrt(n),p=plane(-3.3,3.3,0,1.08*pdf(0)*Math.sqrt(n))
    const v=(x:number)=>pdf(x*Math.sqrt(n))*Math.sqrt(n)
    return {
      desc:'正态总体中第一项与样本均值的抽样分布以相同位置为中心。均值的曲线随样本量增加而集中。',
      plot:<Chart p={p} x={[-3,-2,-1,0,1,2,3]} names={['','密度']}>
        <Stroke pts={p.graph(pdf)} color={blue} dash/>
        <Stroke pts={p.graph(v,-3.3,3.3,240)}/>
      </Chart>,
      legend:<><Key color={blue} dash>仅取第一项</Key><Key>样本均值</Key></>,
      caption:r`标准差分别为 $${f(s)}$ 和约 $${f(h,5)}$`,
      note:r`图上横轴用总体标准差作单位，中心为真实均值。正态独立样本下，两种估计都无偏。样本均值的方差降为原来的 $1/${n}$，只用第一项则没有这种改善。`
    }
  }),
  'ci-mean':scene('固定真值，换一组样本就换一个区间',[range('样本量 n',4,100,25),modes('置信度',['90%','95%','99%'],1)],(n,i)=>{
    const c=[.9,.95,.99][i],z=normalQuantile(.5+c/2),s=2/Math.sqrt(n),h=s*z
    // A fixed set of standardized deviations illustrates coverage, not an estimate.
    const m=[.2,-.86,1.13,.75,-2.18,.12,-.62,1.86,-1.28,.45,2.65]
    const p=plane(4.4,15.6,0,12)
    return {
      desc:'十一组示意样本各产生一条均值区间，竖线标记真均值十。没有跨过竖线的区间单独标色。',
      plot:<Chart p={p} x={[5,8,10,12,15]} axes={false}>
        <Guideline pts={[p.at(10,0),p.at(10,12)]} color={blue}/>
        {m.map((u,k)=>{
          const x=10+u*s,color=Math.abs(u)>z?gold:green
          return <g key={k}><Stroke pts={[p.at(x-h,k+1),p.at(x+h,k+1)]} color={color} width={2.4}/><Point xy={p.at(x,k+1)} r={3.7} color={color}/></g>
        })}
      </Chart>,
      legend:<><Key>覆盖 10</Key><Key color={gold}>未覆盖</Key></>,
      caption:r`区间半宽约为 $${f(h,5)}$`,
      note:'总体正态，已知标准差 2。这里用固定的标准化偏差演示区间的变化，图上覆盖比例只是示例。置信度描述长期重复抽样中构造方法的覆盖率。'
    }
  }),
  'ci-difference':scene('两个均值相减，方差为什么仍要相加',[range('第一组样本量 m',3,60,12),range('第二组样本量 n',3,60,18)],(m,n)=>{
    const v=m+n-2,S=(4*(m-1)+9*(n-1))/v,se=Math.sqrt(S*(1/m+1/n)),t=studentQuantile(.975,v),h=se*t
    return {
      board:<Table columns={['样本','大小','样本方差','离差平方和']} rows={[
        ['甲',m,4,4*(m-1)],['乙',n,9,9*(n-1)],['合并',m+n,f(S,4),f(v*S)]
      ]}/>,
      caption:r`均值差的 95% 区间约为 $(${f(2-h,4)},${f(2+h,4)})$`,
      note:r`独立正态样本，假设总体方差相同但未知，观测均值差为 2。自由度 ${v}，临界值约 $${f(t,4)}$，标准误 $S_p\sqrt{1/m+1/n}\approx ${f(se,4)}$。`
    }
  }),
  'ci-variance':scene('卡方分位点与方差端点的次序',[range('样本量 n',3,60,10),range('样本方差 S²',.5,10,4,.5)],(n,s)=>{
    const m=n-1,b=chiQuantile(.975,m),a=chiQuantile(.025,m),K=m*s
    return {
      board:<Steps lines={[
        ['左侧累计 2.5%',r`$a\approx ${f(a,5)}$`],
        ['左侧累计 97.5%',r`$b\approx ${f(b,5)}$`],
        ['夹住统计量',r`$a\le ${f(K)}/\sigma^2\le b$`],
        ['换成方差',r`$${f(K)}/b\le\sigma^2\le ${f(K)}/a$`]
      ]} active={3}/>,
      caption:r`95% 等尾区间约为 $[${f(K/b,4)},${f(K/a,4)}]$`,
      note:r`正态总体均值未知，使用分母为 $n-1$ 的样本方差。大分位点 b 对应小的方差下界。若问标准差，还要对两个端点分别开平方。`
    }
  }),
} satisfies Collection
