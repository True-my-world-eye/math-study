import {scene,range,plane,Chart,pi,f,region,green,blue,gold,Stroke,Guideline,Point,Key,r,pct,modes,Label,seq,type Collection} from '../model'

export const examples={
  'uniform-region':scene('在圆盘上取等宽的竖带',range('竖带中线 x',-.95,.95,.65,.05),x=>{
    const p=plane(-1.1,1.1,-1.1,1.1,true),t=(v:number)=>Math.sqrt(Math.max(0,1-v*v)),a=x-.05,b=x+.05
    const F=(u:number)=>Math.asin(u)+u*t(u)
    const slice=(n:number)=>p.graph(v=>n*t(v),a,b,40)
    return {
      desc:'单位圆内绿色窄带宽度固定，橙色中线的长度随横坐标改变。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(1)-p.X(0)} fill={blue} fillOpacity=".1" stroke={blue} strokeWidth={2}/>
        <path d={region([...slice(1),...slice(-1).reverse()])} fill={green} opacity=".4"/>
        <Stroke pts={[p.at(x,-t(x)),p.at(x,t(x))]} color={gold}/>
      </Chart>,
      point:p.readX,
      caption:r`$f_X(${f(x)})\approx ${f(2*t(x)/pi,4)}$`,
      note:'这条宽 0.1 的带子占圆盘面积的 '+pct((F(b)-F(a))/pi,3)+'。中线长度除以圆盘面积给出边缘密度。把带子移向边缘，宽度相同，概率却变小。'
    }
  }),
  'extreme-dist':scene('最高分和最低分各落在哪边',[range('单人不超过分数线的概率',0,1,.6,.05,pct1=>pct(pct1)),range('独立且同分布的人数 n',1,12,3)],(a,n)=>{
    const p=plane(0,1,0,1),low=(t:number)=>1-(1-t)**n,high=(t:number)=>t**n
    return {
      desc:'横坐标为单个分数不超过阈值的概率，纵坐标为最高分或最低分不超过阈值的概率。',
      plot:<Chart p={p} x={[0,.5,1]} y={[0,.5,1]} names={['p','概率']}>
        <Guideline pts={[p.at(0,0),p.at(1,1)]}/>
        <Stroke pts={p.graph(high)}/><Stroke pts={p.graph(low)} color={blue}/>
        <Guideline pts={[p.at(a,0),p.at(a,1)]}/>
        <Point xy={p.at(a,high(a))}/><Point xy={p.at(a,low(a))} color={blue}/>
      </Chart>,
      point:p.readX,
      legend:<><Key>最高分</Key><Key color={blue}>最低分</Key></>,
      caption:'最高分不超过线的概率为 '+pct(high(a),3),
      note:r`最高分不超过线，需要每个人都不超过，概率为 $p^{${n}}$。最低分不超过的概率是 $1-(1-p)^{${n}}$，约为 ${pct(low(a),3)}。两条线在只有一人时重合。`
    }
  }),
  'ratio-dist':scene('直线穿过哪条边',range('斜率 z',-1,4,1.5,.05),z=>{
    const a=plane(0,1,0,1,true),b=a.at,cut=z<=1?1:1/z
    const pr=z<=0?0:z<=1?z/2:1-.5/z
    return {
      desc:'单位正方形内，用穿过原点的直线截出 y 不大于 zx 的部分。',
      plot:<Chart p={a} x={[0,.5,1]} y={[0,.5,1]}>
        <path d={region([b(0,0),b(1,0),b(1,1),b(0,1)])} fill="none" stroke={blue}/>
        {z>0&&<path d={region([b(0,0),b(1,0),b(1,Math.min(z,1)),b(cut,z*cut)])} fill={green} opacity=".27"/>}
        {z>=0&&<><Stroke pts={[b(0,0),b(cut,z*cut)]}/><Point xy={b(cut,z*cut)} color={gold}/></>}
      </Chart>,
      caption:r`$P(Y/X\le ${f(z)})\approx ${f(pr,4)}$`,
      note:z<=0?'正方形内部两个坐标都为正，比值不可能小于或等于零。':z<=1?r`交点为 $(1,${f(z)})$，线下是底为 1、高为 $z$ 的三角形，面积为 $z/2$。`:r`交点为 $(1/z,1)$，从总面积减去左上角三角形的面积 $1/(2z)$。把斜率调到 1，两种算法应得到相同结果。`
    }
  }),
  'joint-cdf':scene('扣完两条边，左下角为什么还要加回来',modes('计算步骤',['取大矩形','减去左边','再减底边','补回左下角']),i=>{
    const p=plane(0,1,0,1,true),q=(x:number,y:number,u:number,v:number,color:string)=><rect x={p.X(x)} y={p.Y(v)} width={p.X(u)-p.X(x)} height={p.Y(y)-p.Y(v)} fill={color} opacity=".38"/>
    return {
      desc:'在单位正方形内逐次计算一个矩形的概率。左下角被重复扣去后临时成为负的贡献，用橙色标出。',
      plot:<Chart p={p} x={[0,.3,.9]} y={[.2,.8,1]}>
        {q(.3,.2,.9,.8,green)}
        {i===0&&q(0,.2,.3,.8,blue)}
        {i<2&&q(.3,0,.9,.2,blue)}
        {(i===0||i===2)&&q(0,0,.3,.2,i===0?blue:gold)}
        <path d={region([p.at(.3,.2),p.at(.3,.8),p.at(.9,.8),p.at(.9,.2)])} fill="none" stroke={green} strokeWidth={1.9}/>
      </Chart>,
      legend:<><Key>目标区域</Key><Key color={blue}>多出的面积</Key><Key color={gold}>多扣的面积</Key></>,
      caption:['0.9 × 0.8 = 0.72','0.72 − 0.24 = 0.48','0.48 − 0.18 = 0.30','0.30 + 0.06 = 0.36'][i],
      note:'在单位正方形上均匀取点。'+['先取左下到 $(0.9,0.8)$ 的整块，包含了目标以外的两条带。','去掉前 0.3 宽的竖带，左下角的贡献已经归零。','底边整条再减一次，左下部分被重复扣了，这一步算出的还不是目标概率。','最后补回这块面积。若分布不均匀，四个角改用各自的联合分布函数值。'][i]
    }
  }),
  'joint-table':scene('同一张表，按行求和还是沿斜线求和',modes('要找的事件',['X = 1','Y = 1','X + Y = 1','X = Y'],2),i=>{
    const w=[.1,.2,.3,.4],sel=[[2,3],[1,3],[1,2],[0,3]][i]
    return {
      desc:'两行两列的联合概率表，橙色高亮恰好满足所选事件的格子。',
      plot:<>
        {seq(2).map(k=><g key={k}><Label at={[135+93*k,32]}>Y = {k}</Label><Label at={[49,82+67*k]}>X = {k}</Label></g>)}
        {w.map((x,k)=>{
          const a=93+(k%2)*93,b=46+Math.floor(k/2)*67,t=sel.includes(k)
          return <g key={k}><rect x={a} y={b} width={86} height={60} rx={6} fill={t?gold:blue} opacity={t?.32:.07}/><Label at={[a+43,b+35]}>{x}</Label></g>
        })}
      </>,
      caption:r`$${w[sel[0]]}+${w[sel[1]]}=${f(w[sel[0]]+w[sel[1]])}$`,
      note:['只要求第一坐标，第二坐标的所有可能都要收进这一行。','固定第二坐标，沿对应的列对第一坐标求和。','和为 1 包含两个互斥结果 $(0,1)$ 与 $(1,0)$。','相等的点落在主对角线上，两个值都可能。'][i]
    }
  }),
  'marginal-density':scene('求边缘密度时，哪个坐标要留下',[range('切片位置',.05,.95,.6,.05),modes('保留坐标',['保留 X','保留 Y'])],(a,i)=>{
    const p=plane(0,1,0,1,true),l=i?1-a:a
    return {
      desc:'右下三角形内联合密度为二。竖线长度是 x，横线长度是一减 y，乘以二得到边缘密度。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <path d={region([p.at(0,0),p.at(1,0),p.at(1,1)])} fill={green} fillOpacity=".2" stroke={green}/>
        <Stroke pts={[p.at(a,a),i?p.at(1,a):p.at(a,0)]} color={gold} width={4}/>
        <Point xy={p.at(a,a)} color={gold} open/>
      </Chart>,
      point:(x,y)=>i?p.readY(y):p.readX(x),
      caption:r`$f_${i?'Y':'X'}(${f(a)})=2\times ${f(l)}=${f(2*l)}$`,
      note:i?r`保留 $Y$ 就沿水平方向对 $x$ 积分。从 $x=y$ 到 $x=1$，得到 $2(1-y)$。`:r`保留 $X$ 就沿竖直方向对 $y$ 积分。从 $y=0$ 到 $y=x$，得到 $2x$。`
    }
  }),
  'conditional-dist':scene('把选中的竖线重新当成全部可能',[range('已知 X = x',.1,.95,.5,.05),range('比较 Y 的门槛 y',0,1,.25,.05)],(a,b)=>{
    const p=plane(0,1,0,1,true),v=Math.min(a,b)
    return {
      desc:'在三角形内固定横坐标。蓝线为条件下的整个范围，橙线覆盖其中低于指定门槛的部分。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <path d={region([p.at(0,0),p.at(1,0),p.at(1,1)])} fill={green} fillOpacity=".13" stroke={green}/>
        <Guideline pts={[p.at(0,b),p.at(1,b)]}/>
        <Stroke pts={[p.at(a,0),p.at(a,a)]} color={blue} width={7}/>
        <Stroke pts={[p.at(a,0),p.at(a,v)]} color={gold} width={4}/>
        <Point xy={p.at(a,v)} color={gold}/>
      </Chart>,
      caption:r`$P(Y<${f(b)}\mid X=${f(a)})\approx ${f(v/a,5)}$`,
      note:r`联合密度为 2，边缘密度是 $2x=${f(2*a)}$。相除后，条件密度为 $1/x$，只在 $(0,x)$ 非零。当前概率由长度 $${f(v)}$ 除以整段长 $${f(a)}$ 得到。`
    }
  }),
  'variable-independence':scene('密度恒为常数，就能断定独立吗',[range('门槛 a',.05,.95,.5,.05),modes('均匀区域',['下三角形','正方形'])],(a,i)=>{
    const p=plane(0,1,0,1,true),u=i?a:a*a,w=i?1-a:(1-a)**2
    return {
      desc:'比较横坐标小于门槛和纵坐标大于门槛的联合区域。有色小方块是否在支撑集内决定了联合概率。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <path d={region([p.at(0,0),p.at(1,0),p.at(1,1),p.at(0,i)])} fill={green} fillOpacity=".18" stroke={green}/>
        <path d={region([p.at(0,a),p.at(a,a),p.at(a,1),p.at(0,1)])} fill={gold} fillOpacity={i?.53:.06} stroke={gold} strokeDasharray={i?undefined:'4 2'}/>
      </Chart>,
      legend:<><Key>支撑区域</Key><Key color={gold}>X &lt; a，Y &gt; a</Key></>,
      caption:r`联合概率 $${f(i?u*w:0,5)}$，边缘概率之积 $${f(u*w,6)}$`,
      note:i?'正方形上联合密度为 1，确实能写成两个边缘密度的积。只验证一个事件还不能证明一般独立性。':'橙色区域和三角形内部不相交，而两个边缘事件各自有正概率。找到一次不相等就能否定独立。'
    }
  }),
  'bivariate-normal':scene('两个边缘都是正态，就会联合正态吗',[range('给定一个 X 的取值',-2.5,2.5,1.5,.1),modes('模型',['随机换符号','两者独立'])],(x,i)=>{
    const p=plane(-3,3,-3,3,true)
    return {
      desc:'独立标准正态的等密度线是同心圆，随机换符号构造的联合分布只落在两条直线上。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        {i?seq(6,1).map(k=><circle key={k} cx={p.X(0)} cy={p.Y(0)} r={p.X(k/2)-p.X(0)} fill="none" stroke={green} opacity={1-k*.11} strokeWidth={1.6}/>):<>
          <Stroke pts={p.graph(a=>a)}/><Stroke pts={p.graph(a=>-a)} color={blue}/>
        </>}
        <Guideline pts={[p.at(x,-3),p.at(x,3)]} color={gold}/>
        {!i&&[1,-1].map(k=><Point key={k} xy={p.at(x,k*x)} color={gold} r={4.7}/>)}
      </Chart>,
      caption:'两种模型都满足相关系数为 0',
      note:i?r`给定 $X=${f(x)}$ 后，Y 仍按标准正态分布。此时两者联合正态，零相关可以推出独立。`:r`令 $Y=SX$，S 独立且等概率取正负一。给定 $X=${f(x)}$，只会有 $|Y|=${f(Math.abs(x))}$，两者不独立，无法构成联合正态。`
    }
  }),
  convolution:scene('和固定以后，x 还能取多长一段',range('和 z',0,2,.75,.025),z=>{
    const p=plane(0,1,0,1,true),a=Math.max(0,z-1),b=Math.min(z,1)
    return {
      desc:'直线 x 加 y 等于 z 在单位正方形中截出一段。向横轴投影后的长度给出两个独立均匀变量之和的密度。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <path d={region([p.at(0,0),p.at(1,0),p.at(1,1),p.at(0,1)])} stroke={blue} fill={blue} fillOpacity=".09"/>
        <Stroke pts={[p.at(a,z-a),p.at(b,z-b)]} width={3}/>
        <Guideline pts={[p.at(a,0),p.at(a,z-a)]}/><Guideline pts={[p.at(b,0),p.at(b,z-b)]}/>
        <Stroke pts={[p.at(a,0),p.at(b,0)]} color={gold} width={5}/>
        <Point xy={p.at(a,z-a)}/><Point xy={p.at(b,z-b)}/>
      </Chart>,
      caption:r`$f_{X+Y}(${f(z)})=${f(b-a)}$`,
      note:r`两个独立的单位均匀变量。对 $x$ 积分，范围从 $${f(a)}$ 到 $${f(b)}$。取横轴上的投影长度，若用斜线的弧长就会多出 $\sqrt2$。`
    }
  }),
} satisfies Collection
