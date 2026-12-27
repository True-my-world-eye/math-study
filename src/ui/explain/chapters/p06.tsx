import {scene,range,modes,r,f,pct,Table,seq,Stroke,Point,Chart,plane,Guideline,gold,blue,Arrow,Key,type Collection} from '../model'

import {Bell,pdf,chiDensity,chiQuantile,studentDensity,studentQuantile,fisherDensity,fisherQuantile,normalQuantile} from '../probability'
export const examples={
  sample:scene('为什么最后一份离差不能自由选',[range('第一份离差 a',-3,3,-2,.5),range('第二份离差 b',-3,3,1,.5)],(a,b)=>{
    const v=[a,b,-a-b],ss=v.reduce((u,t)=>u+t*t,0)
    return {
      board:<Table columns={['编号','观测','离差','离差平方']} rows={[...v.map((t,i)=>[i+1,10+t,t,t*t]),['合计',30,0,ss]]} active={2}/>,
      caption:r`$S^2= ${f(ss)}/2=${f(ss/2)}$`,
      note:r`固定样本均值 10。前两个观测值变化时，第三个只能取 $${f(10+v[2])}$。三份离差只有两个能自由变化，估计总体方差时用 $n-1=2$ 作分母。`
    }
  }),
  empirical:scene('相同观测值会让台阶一次跳多高',[range('门槛 x',0,6,2,.1),modes('样本',['1，2，2，5','1，2，3，5'])],(x,i)=>{
    const data=[1,2,2+i,5],p=plane(0,6,0,1.12),v=(t:number)=>data.filter(u=>u<=t).length/4
    const knots=[0,...new Set(data),6]
    return {
      desc:'每次观察增加四分之一的质量，遇到相同观察值时一次增加两份。',
      plot:<Chart p={p} x={seq(7)} y={[.25,.5,.75,1]} names={['x','Fₙ']}>
        {knots.slice(1).map((b,k)=><g key={k}>
          <Stroke pts={[p.at(knots[k],v(knots[k])),p.at(b,v(knots[k]))]}/>
          {b<6&&<><Point xy={p.at(b,v(knots[k]))} open/><Point xy={p.at(b,v(b))}/></>}
        </g>)}
        <Guideline pts={[p.at(x,0),p.at(x,1.05)]} color={gold}/>
        <Point xy={p.at(x,v(x))} r={5} color={gold}/>
      </Chart>,
      point:p.readX,
      caption:r`$F_4(${f(x)})=${v(x)*4}/4=${v(x)}$`,
      note:'此处计入所有小于或等于门槛的观察值。'+(i?'四个读数彼此不同，每个台阶都跳四分之一。':'观测值 2 出现了两次。门槛一到 2，累计个数就从 1 跳到 3。')
    }
  }),
  'chi-square':scene('多平方几项，卡方分布怎样变化',range('自由度 ν',2,25,5),n=>{
    const q=chiQuantile(.95,n),b=10*Math.ceil((n+4*Math.sqrt(2*n))/10)
    const cap=chiDensity(Math.max(0,n-2),n)*1.12
    return {
      desc:'卡方密度曲线只在非负半轴，右尾百分之五的部分用橙色标出。',
      plot:<Bell a={0} b={b} cap={cap} ticks={seq(6).map(k=>b*k/5)} density={x=>chiDensity(x,n)} marks={[q]} shade={[[q,b]]}/>,
      caption:r`$\chi^2_{0.05}(${n})\approx ${f(q,5)}$`,
      note:r`${n} 个独立标准正态的平方和，均值为 ${n}，方差为 ${2*n}。图中右尾对应上侧 5% 分位点。若从正态样本扣除样本均值，要用 ${n+1} 个观测才留下这些自由度。`
    }
  }),
  'student-t':scene('样本较少时，为什么 t 临界值更大',[range('自由度 ν',1,60,5),modes('两侧合计概率',['10%','5%','1%'],1)],(n,i)=>{
    const a=[.1,.05,.01][i],q=studentQuantile(1-a/2,n),z=normalQuantile(1-a/2),b=Math.max(4.5,Math.ceil(1.22*q))
    return {
      desc:'t 分布密度和标准正态虚线在同一坐标系中，两侧标出 t 临界点以外的区域。',
      plot:<Bell density={x=>studentDensity(x,n)} refCurve={pdf} a={-b} b={b} ticks={[-b,-b/2,0,b/2,b]} shade={[[-b,-q],[q,b]]} marks={[q,-q]}/>,
      legend:<><Key>t 密度</Key><Key color={blue} dash>标准正态</Key></>,
      caption:r`$t_{${a/2}}(${n})\approx ${f(q,5)}$，$z_{${a/2}}\approx ${f(z,5)}$`,
      note:r`两侧各留 ${pct(a/2,2)}，查表的左侧累计概率为 $${f(1-a/2,4)}$。自由度增大，t 的尾部收窄。图只画有限区间，两端之外仍有概率。`
    }
  }),
  'f-dist':scene('把方差比倒过来，别忘了换自由度',[range('分子自由度 m',2,24,5),range('分母自由度 n',2,30,10)],(m,n)=>{
    const x=fisherQuantile(.95,m,n),z=fisherQuantile(.05,n,m)
    const b=Math.max(4,Math.ceil(1.25*x)),mode=m===2?0:(m-2)*n/(m*(n+2))
    return {
      desc:'F 密度的上侧百分之五位置。取倒数后，这是交换两个自由度的新分布的下侧百分之五位置。',
      plot:<Bell density={t=>fisherDensity(t,m,n)} a={0} b={b} cap={1.15*fisherDensity(mode,m,n)} shade={[[x,b]]} marks={[x]} ticks={seq(5).map(k=>k*b/4)}/>,
      caption:r`$F_{0.05}(${m},${n})\approx ${f(x,5)}$`,
      note:r`若随机量超过图中的临界值，倒数就小于 $${f(z,6)}$。倒数服从 $F(${n},${m})$，用上侧记号，该下界是 $F_{0.95}(${n},${m})$。`
    }
  }),
  quantile:scene('左侧累计概率和上侧下标怎样换算',[range('上侧概率 α',.01,.99,.05,.01,a=>pct(a)),modes('分布',['标准正态','t (9)','χ² (9)','F (5,10)'])],(a,i)=>{
    const q=[()=>normalQuantile(1-a),()=>studentQuantile(1-a,9),()=>chiQuantile(1-a,9),()=>fisherQuantile(1-a,5,10)][i]()
    const lo=[-4,-5,0,0][i],hi=[4,5,26,7][i]
    const fn=[pdf,(x:number)=>studentDensity(x,9),(x:number)=>chiDensity(x,9),(x:number)=>fisherDensity(x,5,10)][i]
    return {
      desc:'标出密度曲线右侧指定面积，切分点等价于按一减该面积查左侧分布函数。',
      plot:<Bell density={fn} a={lo} b={hi} cap={[.45,.45,.12,.82][i]} ticks={seq(5).map(k=>lo+(hi-lo)*k/4)} marks={[q]} shade={[[q,hi]]}/>,
      caption:r`上侧分位点约为 $${f(q,6)}$`,
      note:r`右侧概率是 $${f(a)}$，查左侧分布函数时要找 $${f(1-a)}$。`+(i<2?'这个分布关于零对称，交换左右尾可把临界值变号。':'这个分布只取非负值，两侧分位点需要分别计算。')
    }
  }),
  sampling:scene('两次正态观测，平均方向和离差方向',[range('样本平均 m',-1,1,.5,.05),range('半差 d',-1,1,.75,.05)],(m,t)=>{
    const p=plane(-2.2,2.2,-2.2,2.2,true),x=m+t,y=m-t
    return {
      desc:'观测向量分解为对角线方向的均值分量与垂直方向的离差分量。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]} names={['X₁','X₂']}>
        <Guideline pts={[p.at(-2,-2),p.at(2,2)]}/><Guideline pts={[p.at(-2,2),p.at(2,-2)]}/>
        <Arrow a={p.at(0,0)} b={p.at(m,m)}/><Arrow a={p.at(m,m)} b={p.at(x,y)} color={blue}/>
        <Point xy={p.at(x,y)} color={gold}/>
      </Chart>,
      legend:<><Key>均值方向</Key><Key color={blue}>离差方向</Key></>,
      caption:r`$\bar X=${f(m)}$，$S^2=2d^2=${f(2*t*t,4)}$`,
      note:'取 $X_1=m+d$，$X_2=m-d$。两个方向正交。对独立同分布的正态观测，这两组线性组合联合正态且不相关，所以均值与离差独立。'
    }
  }),
} satisfies Collection
