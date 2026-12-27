import {scene,range,modes,plane,Stroke,Chart,Point,green,blue,gold,muted,Guideline,Key,f,r,angle,par,pi,Arrow,seq,trace,Table,pct,type XY,region,Label,Steps,type Collection} from '../model'

export const examples={
  domain:scene('一个输入空缺，一个输出空缺',[range('距禁取值的偏移量',-2,2,.5,.25),modes('寻找方向',['给 x 求 y','给 y 找 x'])],(h,i)=>{
    const p=plane(-2.5,6.5,-1.5,7.5),a=p.at,v=(x:number)=>3+1/(x-2)
    const x=2+(h===0?0:i?1/h:h),y=3+(h===0?0:i?h:1/h)
    return {
      desc:'双曲线两支分别靠近 x 等于二和 y 等于三的虚线。标出所选输入和输出在曲线上的交点。',
      plot:<Chart p={p} x={[0,2,4,6]} y={[1,3,5,7]}>
        <Guideline pts={[a(2,-2),a(2,8)]} color={i?muted:gold}/><Guideline pts={[a(-3,3),a(7,3)]} color={i?gold:muted}/>
        <Stroke pts={p.graph(v,-2.5,1.81)}/><Stroke pts={p.graph(v,2.19,6.5)}/>
        {h!==0&&<><Stroke pts={[a(0,y),a(x,y),a(x,0)]} width={1.4} color={blue}/><Point xy={a(x,y)} color={gold}/></>}
      </Chart>,
      caption:h===0?i?'输出 3 没有原像':'输入 2 不合法':i?r`$y=${f(y)}\Rightarrow x=${f(x)}$`:r`$x=${f(x)}\Rightarrow y=${f(y)}$`,
      note:i?'反推 $x=2+1/(y-3)$。把偏移量调到零，水平线就找不到交点。':'用 $y=3+1/(x-2)$。把偏移量调到零，竖线就落在不能代入的位置。'
    }
  }),
  compose:scene('开平方究竟找回了哪个输入',[range('原输入 x',-2,2,-1.5,.1),modes('反解时取哪一支',['非负支','非正支'])],(x,i)=>{
    const p=plane(-2.2,2.2,-.3,4.4),a=p.at,y=x*x,t=(i?-1:1)*Math.abs(x)
    return {
      desc:'抛物线上两点高度相同，选择不同的半支决定反解取哪个点。',
      point:p.readX,
      plot:<Chart p={p} x={[-2,-1,0,1,2]} y={[1,2,3,4]}>
        <Stroke pts={p.graph(k=>k*k)} color={muted} dash/>
        <Stroke pts={p.graph(k=>k*k,i?-2.1:0,i?0:2.1)} width={3}/>
        <Guideline pts={[a(-2.1,y),a(2.1,y)]} color={blue}/>
        <Point xy={a(x,y)} r={6} color={blue} open/><Point xy={a(t,y)} color={gold}/>
      </Chart>,
      legend:<><Key color={blue} dot>原输入</Key><Key color={gold} dot>反解</Key></>,
      caption:r`$${par(x)}\to ${f(y)}\to ${f(t)}$`,
      note:'反解取 $'+(i?'-':'')+'\\sqrt y$。'+(t===x?'原输入落在选定分支内，可以原路返回。':'原输入在另一支。平方抹掉了符号，反解只能找回选定半轴上的点。')
    }
  }),
  'elementary-function':scene('把角度送回反正弦的主值区间',range('原角 θ',-360,360,150,5,a=>a+'°'),a=>{
    const p=plane(-360,360,-1.2,1.2),s=(t:number)=>Math.sin(angle(t)),b=Math.round(Math.asin(s(a))*180/pi)
    return {
      desc:'正弦曲线中间加粗的是反正弦选取的区段。一条水平线在这个区段只有一个交点。',
      point:p.readX,
      plot:<Chart p={p} x={[-360,-180,-90,90,180,360]} y={[-1,1]} names={['°','sin']}>
        <rect x={p.X(-90)} y={p.top} width={p.X(90)-p.X(-90)} height={p.bottom-p.top} fill={green} opacity=".1"/>
        <Stroke pts={p.graph(s)} color={muted}/><Stroke pts={p.graph(s,-90,90)} width={3}/>
        <Guideline pts={[p.at(-360,s(a)),p.at(360,s(a))]} color={gold}/>
        <Point xy={p.at(a,s(a))} r={6} color={blue} open/><Point xy={p.at(b,s(a))} color={gold}/>
      </Chart>,
      caption:r`$\arcsin(\sin ${par(a)}^\circ)=${b}^\circ$`,
      note:'蓝圈表示原角，橙点表示主值。'+(a===b?'原角已在规定的区间内，两个点重合。':r`两处正弦值相同，约为 $${f(s(a))}$，只有橙点落在 $[-90^\circ,90^\circ]$ 内。`)
    }
  }),
  parity:scene('从对称中心向两侧走同样远',[range('距离 h',0,2,1.5,.1),modes('对称方式',['中心对称','轴对称'])],(h,i)=>{
    const p=plane(-.15,4.15,-4,14),v=(x:number)=>5+(x-2)**(i?2:3),l=v(2-h),u=v(2+h)
    return {
      desc:'沿着 x 等于二两侧取点。两支高度相等时关于竖线对称，两个高度的平均数为五时关于定点对称。',
      plot:<Chart p={p} x={[0,1,2,3,4]} y={[0,5,10]}>
        <Guideline pts={[p.at(2,-4),p.at(2,14)]}/><Guideline pts={[p.at(0,5),p.at(4,5)]}/>
        <Stroke pts={p.graph(v)}/>
        <Stroke pts={[p.at(2-h,l),p.at(2+h,u)]} color={blue}/>
        <Point xy={p.at(2,5)} color={gold}/><Point xy={p.at(2-h,l)}/><Point xy={p.at(2+h,u)}/>
      </Chart>,
      caption:i?r`$f(2-h)=f(2+h)=${f(l)}$`:r`$\dfrac{${f(l)}+${f(u)}}2=5$`,
      note:i?r`观察 $f(x)=(x-2)^2+5$。连线始终水平，中点落在对称轴 $x=2$ 上。`:r`观察 $f(x)=(x-2)^3+5$。连线的中点始终是 $(2,5)$，两边相对 5 的偏差正好相反。`
    }
  }),
  period:scene('重复的图形一定有界吗',[range('距周期端点的角度',0,90,20,1,x=>x+'°'),modes('每段的形状',['正弦绝对值','取倒数并补点'],1)],(a,i)=>{
    const p=plane(0,540,0,i?6:1.2),v=(x:number)=>x%180===0?0:i?1/Math.abs(Math.sin(angle(x))):Math.abs(Math.sin(angle(x)))
    return {
      desc:'相邻三个周期相同。取倒数并在端点定义为零时，每一段都能无限向上延伸。',
      plot:<Chart p={p} x={[0,180,360,540]} y={i?[1,3,5]:[.5,1]} names={['°','y']}>
        {seq(3).map(t=><g key={t}>
          <Stroke pts={p.graph(v,t*180+(i?4:0),(t+1)*180-(i?4:0))}/>
          <Point xy={p.at(180*t,0)}/><Point xy={p.at(180*t+a,Math.min(v(a),p.y1))} color={gold}/>
          {v(a)>p.y1&&<Arrow a={p.at(180*t+a,p.y1-.8)} b={p.at(180*t+a,p.y1)} color={gold}/>}
        </g>)}<Point xy={p.at(540,0)}/>
      </Chart>,
      caption:r`三个周期中对应的高度都约为 $${f(v(a))}$`,
      note:i?'试比较 0° 和 1°。即使端点取值为零，越靠近它，倒数仍能超过任意给定的数。向上箭头表示超过图框。':'一个周期内连续且有界，重复任意多次后仍然只能取到 0 和 1 之间的值。'
    }
  }),
  'limit-def':scene('误差带能从哪一项起罩住整个尾部',[range('允许误差 ε',.05,.4,.15,.05),modes('数列',['交替趋近','隔项偏离'])],(eps,i)=>{
    const p=plane(0,28,0,2),v=(n:number)=>1+(i&&n%2?.5:(-1)**n/n)
    const N=Math.floor(1/eps+1e-8)+1
    return {
      desc:'围绕一的误差带内是绿色点，橙色点未进入严格误差带。另一数列的奇数项永远停在带外。',
      plot:<Chart p={p} x={[1,5,10,15,20,25]} y={[.5,1,1.5,2]} names={['n','aₙ']}>
        <rect x={p.left} y={p.Y(1+eps)} width={p.right-p.left} height={p.Y(1-eps)-p.Y(1+eps)} fill={green} opacity=".18"/>
        {!i&&<Guideline pts={[p.at(N,0),p.at(N,2)]} color={blue}/>}
        {seq(28,1).map(n=><Point key={n} xy={p.at(n,v(n))} r={3.7} color={Math.abs(v(n)-1)+1e-10>=eps?gold:green}/>)}
      </Chart>,
      caption:i?'找不到这样的起点':r`从 $n=${N}$ 起，$|a_n-1|<${f(eps)}$`,
      note:i?'偶数项为 $1+1/n$，奇数项恒为 1.5。只看偶数项会误判，误差再小也不能放过奇数项。':r`$a_n=1+(-1)^n/n$。解 $1/n<\varepsilon$，要取严格大于 $1/\varepsilon$ 的整数。恰好压在边上的点不计入。`
    }
  }),
  'limit-sides':scene('从两侧靠近一个空点',[range('到 1 的距离 h',.01,.9,.3,.01),modes('在 1 处',['不定义','补成 2','补成 7'])],(h,i)=>{
    const p=plane(0,2,0,7.5),v=(x:number)=>x+1
    return {
      desc:'左右两点随距离缩小同时趋于空点，在空点处补值不会改变两侧的轨迹。',
      plot:<Chart p={p} x={[0,1,2]} y={[1,2,3,7]}>
        <Stroke pts={p.graph(v)}/>
        <Point xy={p.at(1,2)} open={i!==1} r={5}/>{i===2&&<Point xy={p.at(1,7)}/>}
        {[-h,h].map(k=><g key={k}><Guideline pts={[p.at(1+k,0),p.at(1+k,2+k)]}/><Point xy={p.at(1+k,2+k)} color={k<0?blue:gold}/></g>)}
      </Chart>,
      caption:r`左侧 $${f(2-h)}$，右侧 $${f(2+h)}$`,
      note:r`$x\ne1$ 时分式约成 $x+1$。两点相差 $2h=${f(2*h)}$。`+['空点本身不参加极限计算。','补成 2 后，极限与函数值相等。','抬高到 7 的只有一个点。'][i]
    }
  }),
  'limit-rules':scene('极限为正时，附近能否跨过零',[range('邻域半径 δ',.1,2.5,1,.1),modes('考察函数',['2 + x','x','x²'])],(h,i)=>{
    const p=plane(-2.5,2.5,-2.8,6.3),v=(x:number)=>[2+x,x,x*x][i]
    return {
      desc:'在原点两侧考察函数，绿色是所选邻域内的图像，邻域端点不取。',
      plot:<Chart p={p} x={[-2,-1,0,1,2]} y={[-2,2,4,6]}>
        <rect x={p.X(-h)} y={p.top} width={p.X(h)-p.X(-h)} height={p.bottom-p.top} fill={blue} opacity=".1"/>
        <Stroke pts={p.graph(v)} color={muted}/><Stroke pts={p.graph(v,-h,h)} width={3}/>
        {[-h,h,0].map(t=><Point key={t} xy={p.at(t,v(t))} open/>)}
      </Chart>,
      point:x=>Math.abs(p.readX(x)),
      caption:i===1||(!i&&h>2)?'所选邻域中能取到正值与负值':'去心邻域内严格为正',
      note:i?'这里极限是 0。比较一次和二次函数，仅靠极限值判断不了附近的符号。':h>2?'范围取得太大，试把半径缩到 1。极限只保证充分靠近时的符号。':r`此时 $f(x)>${f(2-h)}$。把半径取作 1，函数值就与零隔开了至少一个单位。`
    }
  }),
  squeeze:scene('把振荡装进越来越窄的带子',[range('观察半径 δ',.02,.5,.24,.02),modes('振幅',['乘 x','保持不变'])],(h,i)=>{
    const p=plane(-h,h,-1.12,1.12),amp=(t:number)=>i?1:Math.abs(t)
    const curve=(sgn:number)=>trace(550,u=>{
      const t=sgn/(1/h+u*175)
      return p.at(t,(i?1:t)*Math.sin(1/t))
    })
    return {
      desc:'横向放大原点附近，纵轴尺度保持固定。橙虚线夹住两侧的振荡曲线。',
      plot:<Chart p={p} x={[-h,0,h]} y={[-1,1]}>
        <Guideline pts={p.graph(amp)} color={gold}/><Guideline pts={p.graph(x=>-amp(x))} color={gold}/>
        <Stroke pts={curve(-1)} width={1.5}/><Stroke pts={curve(1)} width={1.5}/>
        <Point xy={p.at(0,0)} open r={3}/>
      </Chart>,
      caption:i?r`$|\sin (1/x)|\le1$`:r`$|x\sin (1/x)|\le |x|\le ${f(h)}$`,
      note:(i?'振幅固定，正负峰值会在任意小的邻域里反复出现。':'纵轴保持不变，缩小半径会让所有起伏一起变小。')+'图中仅画出两侧有限个周期，靠近零处仍会继续振荡。'
    }
  }),
  recurrence:scene('递推式的不动点一定是极限吗',[range('算到第几项',2,9,4),modes('递推规则',['开方','反复折返'])],(n,i)=>{
    const p=plane(0,2.25,0,2.25,true),v=(x:number)=>i?1-x:Math.sqrt(x+2)
    const a=[i?0:1]
    for(let j=1;j<n;j++)a.push(v(a[j-1]))
    const stairs=a.slice(0,-1).flatMap((x,t)=>[p.at(x,t?x:0),p.at(x,v(x)),p.at(v(x),v(x))])
    return {
      desc:'在递推曲线和对角线间交替作竖线和横线。交点给出候选极限，台阶路径显示数列是否接近它。',
      plot:<Chart p={p} x={[0,1,2]} y={[1,2]}>
        <Stroke pts={p.graph(x=>x)} color={blue} dash/><Stroke pts={p.graph(v,0,i?1:2.25)}/>
        <Stroke pts={stairs} color={gold} width={1.7}/><Point xy={p.at(a[n-1],a[n-1])} color={gold}/>
        <Point xy={p.at(i?.5:2,i?.5:2)} open/>
      </Chart>,
      caption:r`$a_{${n-1}}\approx ${f(a[n-2],6)}\to a_{${n}}\approx ${f(a[n-1],6)}$`,
      note:i?'从 0 出发，下一项是 1，再下一项又是 0。两条线虽交于 $(0.5,0.5)$，台阶一直绕圈。':'竖着读下一项，横着把它送回输入轴。图像提示递增，证明还要用上界 2 和递推不等式。'
    }
  }),
  'small-order':scene('先选比较对象，再谈阶数',[range('取 x = 10⁻ⁿ 中的 n',1,5,2),modes('比较基准',['x²','3x²','x³'])],(n,i)=>{
    const row=(k:number)=>{
      const x=10**-k,v=3-7*x
      return [k,r`$10^{-${k}}$`,f(x,5),f([v,v/3,v/x][i],6)]
    }
    return {
      board:<Table columns={['n','x','$x^3/x^2$','$f/$ 基准']} rows={seq(5,1).map(row)} active={n-1} em={3}/>,
      caption:r`$f=3x^2-7x^3$，比值约为 $${row(n)[3]}$`,
      note:[r`除以 $x^2$ 后只剩 $3-7x$，趋于 3，说明同阶。`,r`再把系数 3 计入基准，比值才趋于 1，这给出等价无穷小。`,r`除以 $x^3$ 得 $3/x-7$，在这里从右边趋于正无穷。基准比原函数小了一阶。`][i]
    }
  }),
  equivalent:scene('主项抵消后，误差占了多少',[range('正数 x',.01,1,.4,.01),modes('原来的算式',['相减','相乘'])],(x,i)=>{
    const u=x+x*x,orig=i?u*x:x*x,sub=i?x*x:0,rel=Math.abs(orig-sub)/orig
    return {
      board:<Table columns={['考察量','原式','替换后']} rows={[
        ['$u$',f(u,5),f(x)],['$v$',f(x),f(x)],[i?'$uv$':'$u-v$',f(orig,6),f(sub,6)],['相对误差','0',pct(rel,2)]
      ]} active={2}/>,
      caption:'替换后，相对误差为 '+pct(rel,2),
      note:r`取 $u=x+x^2$，$v=x$。`+(i?r`乘积的绝对误差为 $x^3$，相对误差为 $x/(1+x)$，随 $x$ 变小而趋零。`:r`差值本来全来自 $x^2$，一换就全部消失。哪怕把 $x$ 调得再小，相对误差仍是 100%。`)
    }
  }),
  'trig-limit':scene('用三块面积夹住一个角',range('圆心角',1,60,36,1,v=>v+'°'),a=>{
    const t=angle(a),c=Math.cos(t),s=Math.sin(t),o:XY=[111,177],u:XY=[199,177],v:XY=[199,177-88*Math.tan(t)],b:XY=[111+88*c,177-88*s]
    return {
      desc:'单位圆中按面积从大到小叠放外切三角形、扇形和内接三角形。',
      plot:<>
        <path d={region([o,u,v])} stroke={gold} fill={gold} fillOpacity=".28"/>
        <path d={r`M111 177H199A88 88 0 0 0 ${b.join(' ')}Z`} fill={blue} stroke={blue} fillOpacity=".47"/>
        <path d={region([o,u,b])} fill={green} stroke={green} fillOpacity=".33"/>
        <Stroke pts={trace(50,k=>[111+88*Math.cos(k*pi/2),177-88*Math.sin(k*pi/2)])} color={blue}/>
        <Stroke pts={[o,v]}/><Point xy={b}/>
        <Label at={[99,191]}>O</Label><Label at={[155,196]}>1</Label><Label at={[214,172]} anchor="start" color={gold}>tan x</Label>
        <Label at={[99,47]} anchor="end" color={blue}>x ≈ {f(t)}</Label>
      </>,
      legend:<><Key>内接</Key><Key color={blue}>扇形</Key><Key color={gold}>外切</Key></>,
      caption:r`$${f(c,5)}<\dfrac{\sin x}{x}\approx ${f(s/t,5)}<1$`,
      note:r`$x$ 是弧度。把三块面积都乘 2，依次约为 $${f(s,5)}$、$${f(t,5)}$、$${f(Math.tan(t),5)}$。调小圆心角，看两边的界如何靠拢。`
    }
  }),
  'power-limit':scene('增长拆得越细，会一直变大吗',[range('分成 2ᵏ 次，选择 k',0,12,3),modes('总增长参数 a',['1','2','−0.5'])],(k,i)=>{
    const a=[1,2,-.5][i],n=2**k,A=Math.exp(a),total=(j:number)=>Math.exp(2**j*Math.log1p(a/2**j))
    const p=plane(0,12,Math.min(A,total(0))-.06,Math.max(A,total(0))+.06)
    return {
      desc:'分段次数按二的幂次增加，累计因子逐渐接近以 e 为底的指数。',
      point:p.readX,
      plot:<Chart p={p} x={[0,3,6,9,12]} y={[total(0),A]} names={['k','累计因子']}>
        <Guideline pts={[p.at(0,A),p.at(12,A)]} color={blue}/>
        <Stroke pts={seq(13).map(j=>p.at(j,total(j)))}/>
        <Point xy={p.at(k,total(k))} color={gold} r={5}/>
      </Chart>,
      caption:r`$(1+${par(a)}/${n})^{${n}}\approx ${f(total(k),6)}$`,
      note:r`取对数，$n\ln(1+a/n)\approx ${f(n*Math.log1p(a/n),6)}$。它趋于 $${a}$，所以累计因子趋于 $e^{${a}}\approx ${f(A,6)}$。`
    }
  }),
  rationalize:scene('同一个根式，换方向后还能抵消吗',[range('取 |x| = 10ⁿ 的 n',1,6,2),modes('趋近方向',['正无穷','负无穷'])],(n,i)=>{
    const row=(j:number)=>{
      const x=(i?-1:1)*10**j,t=Math.sqrt(1+1/x)
      return [x,f(t,6),f(i?-x*(t+1):1/(t+1),7)]
    }
    return {
      board:<Table columns={['x',r`$\sqrt{1+1/x}$`,r`$\sqrt{x^2+x}-x$`]} rows={seq(6,1).map(row)} active={n-1}/>,
      caption:i?r`$|x|\big(\sqrt{1+1/x}+1\big)$`:r`$1/\big(\sqrt{1+1/x}+1\big)$`,
      note:i?'此时 $|x|=-x$，两项同号，相加后约为 $2|x|$，不再有短差。':'两大数相减，先乘共轭式。最后一列用化简后的式子计算，避免把前面相同的有效数字一起舍掉。'
    }
  }),
  hospital:scene('导数之比没有极限，原比值呢',[range('靠近零的第 n 轮',1,8,2),modes('取样位置',['整圈','多半圈','多四分之一圈'])],(n,i)=>{
    const row=(k:number)=>{
      const t=(2*k+[0,1,.5][i])*pi,x=1/t,s=i===2?1:0,c=[1,-1,0][i]
      return [k,f(x,5),f(1+x*s,5),f(1+2*x*s-c,5)]
    }
    return {
      board:<Table columns={['n','x','$f(x)/x$',"$f'(x)$"]} rows={seq(8,1).map(row)} active={n-1}/>,
      caption:r`$1/x=2n\pi${['','+\\pi','+\\pi/2'][i]}$`,
      note:r`取 $f=x+x^2\sin(1/x)$。原比值与 1 之差至多为 $|x|$。导数中多出的 $-\cos(1/x)$ 在整圈和多半圈时分别是 $-1$、$1$，不能用洛必达法则得出结果。`
    }
  }),
  'taylor-limit':scene('写到哪一阶，余项才足够小',[modes('保留到几阶',['一次','二次','三次','五次'],2),range('核对点 x',.05,1,.5,.05)],(i,x)=>{
    const approx=i<=1?0:i===2?-1/6:-1/6+x*x/120
    const exact=(Math.sin(x)-x)/x**3
    return {
      board:<Steps lines={[
        ['展开',r`$\sin x=x${['','', '-x^3/6','-x^3/6+x^5/120'][i]}+o(x^{${[1,2,3,5][i]}})$`],
        ['减去 x',r`$${['o(x)','o(x^2)','-x^3/6+o(x^3)','-x^3/6+x^5/120+o(x^5)'][i]}$`],
        ['除以三次方',r`$${['o(1/x^2)','o(1/x)','-1/6+o(1)','-1/6+x^2/120+o(x^2)'][i]}$`]
      ]} active={2}/>,
      caption:i<2?'现有余项不能决定极限':r`已知项约为 $${f(approx,6)}$，极限是 $-1/6$`,
      note:r`$x=${x}$ 时原比值约为 $${f(exact,6)}$。`+(i<2?'一、二阶项都抵消或为零。仅凭余项，不能直接把商当成零。':'再提高阶数可改进邻近点的估计，但求极限只需要确定到三次项。')
    }
  }),
  continuity:scene('把零点补到哪个高度',range('补入的函数值',0,2,.5,.05),h=>{
    const p=plane(-1.25,1.25,-.08,2.2),v=(x:number)=>x===0?1:Math.expm1(x)/x
    return {
      desc:'函数在零附近从两侧趋于一，移动实心点使它与函数的空点重合。',
      point:(_,y)=>p.readY(y),
      plot:<Chart p={p} x={[-1,0,1]} y={[0,1,2]}>
        <Stroke pts={p.graph(v)}/><Point xy={p.at(0,1)} open r={6}/>
        <Guideline pts={[p.at(0,1),p.at(0,h)]} color={gold}/><Point xy={p.at(0,h)} r={4.5} color={gold}/>
      </Chart>,
      caption:h===1?'点值恰好等于极限，补成了连续函数':r`$|f(0)-1|=${f(Math.abs(h-1))}$`,
      note:r`对 $x\ne0$ 固定 $f(x)=(e^x-1)/x$。两侧极限可用指数函数在零点的导数求出。只调点值，不会改动曲线的其他部分。`
    }
  }),
  discontinuity:scene('只改中间一个点，能接上两边吗',modes('零点附近的图形',['空点','跳跃','无界','振荡']),i=>{
    const p=plane(-1,1,-2.4,2.4)
    const side=(s:number)=>i===3?trace(760,t=>p.at(s/(1+160*t),Math.sin(s*(1+160*t)))):p.graph(x=>i===0?1+x:i===1?s:1/x,...(s>0?[i===2?.3:0,1] as const:[-1,i===2?-.3:0] as const))
    return {
      desc:'用四种图像比较零点的左右极限。能补成连续的只有两侧趋于同一有限数的情形。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-2,-1,1,2]}>
        <Stroke pts={side(-1)} color={blue} width={i===3?1.45:2.5}/><Stroke pts={side(1)} width={i===3?1.45:2.5}/>
        {i<2&&<Point xy={p.at(0,1)} open/>}{i===1&&<Point xy={p.at(0,-1)} open color={blue}/>}
      </Chart>,
      caption:['第一类 · 可去间断','第一类 · 跳跃间断','第二类 · 无穷间断','第二类 · 振荡间断'][i],
      note:['两侧都趋于 1，只要补上 $f(0)=1$。','左侧恒为 $-1$，右侧恒为 $1$。任何一个点值至多与其中一侧吻合。','两支 $1/x$ 都没有有限极限，图框外仍会继续向上或向下。',r`$\sin(1/x)$ 只在 $[-1,1]$ 里振荡，仍没有单一的极限。这里只展示两侧有限个周期。`][i]
    }
  }),
  ivt:scene('用二分法夹住一个根',range('已二分的次数',0,12,2),k=>{
    const v=(x:number)=>x**3+x-1
    let a=0,b=1
    for(let j=0;j<k;j++){const m=(a+b)/2;if(v(m)>0)b=m;else a=m}
    const mid=(a+b)/2,p=plane(0,1,-1,1)
    return {
      desc:'端点异号的区间每次缩短一半，阴影保留仍含零点的一段。',
      plot:<Chart p={p} x={[0,.25,.5,.75,1]} y={[-1,1]}>
        <rect x={p.X(a)} y={p.top} width={p.X(b)-p.X(a)} height={p.bottom-p.top} fill={blue} opacity=".17"/>
        <Stroke pts={p.graph(v)}/>
        {[a,b].map(x=><g key={x}><Guideline pts={[p.at(x,0),p.at(x,v(x))]}/><Point xy={p.at(x,v(x))} color={blue}/></g>)}
        <Point xy={p.at(mid,v(mid))} color={gold}/>
      </Chart>,
      caption:r`根在 $[${f(a,12)},${f(b,12)}]$ 内`,
      note:r`$f(x)=x^3+x-1$ 在中点的值约为 $${f(v(mid),7)}$，下次留下${v(mid)>0?'左':'右'}半段。若直接用本次中点近似，绝对误差不超过 $2^{-${k+1}}$。`
    }
  }),
} satisfies Collection
