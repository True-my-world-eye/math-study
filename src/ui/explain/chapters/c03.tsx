import {scene,range,modes,plane,Stroke,Chart,Point,green,blue,gold,Guideline,Key,f,r,Tangent,Table,seq,Label,muted,site,Arrow,trace,type Collection} from '../model'

export const examples={
  fermat:scene('从两边逼近最高处',[range('距离 h',.01,1,.5,.01),modes('检查前提',['光滑内点','尖角','右端点'])],(h,i)=>{
    const p=plane(-1.1,1.1,-.25,1.3),v=(x:number)=>i===2?1+x:i?1-Math.abs(x):1-x*x
    return {
      desc:'极大值处，两侧的割线斜率符号相反。尖角处的差商无法合一，端点则只有一侧。',
      plot:<Chart p={p} x={[-1,0,1]} y={[1]}>
        <Stroke pts={p.graph(v,-1,i===2?0:1)} width={3}/>
        {(i===2?[-h]:[-h,h]).map(x=><g key={x}>
          <Tangent p={p} x={0} y={1} m={(v(x)-1)/x} color={x<0?blue:gold} dash/>
          <Point xy={p.at(x,v(x))} color={x<0?blue:gold}/>
        </g>)}
        <Point xy={p.at(0,1)}/>
      </Chart>,
      caption:i===2?'只有左差商，值为 1':r`左差商 $${f(i?1:h)}$，右差商 $-${f(i?1:h)}$`,
      note:['$1-x^2$ 在零点可导，两个方向的差商趋于同一个数，又各有符号限制，只能趋于零。','$1-|x|$ 在零点也最高，可两侧差商永远相差 2，不能套用费马引理。','限制在 $[-1,0]$ 上的 $1+x$，最高点在右端。缺了右侧的信息，不能断言斜率为零。'][i]
    }
  }),
  rolle:scene('等高的端点之间，哪里能画水平线',[range('区间半长 a',.3,2,1.5,.05),modes('曲线',['平滑的谷底','折角','中间挖空'])],(a,i)=>{
    const p=plane(-2.2,2.2,-.25,4.4),v=(x:number)=>i===1?Math.abs(x):x*x
    return {
      desc:'端点等高的三种图像，分别检查区间连续和内部可导两个前提。',
      plot:<Chart p={p} x={[-2,-1,0,1,2]} y={[1,2,3,4]}>
        <Guideline pts={[p.at(-a,v(a)),p.at(a,v(a))]} color={blue}/>
        <Stroke pts={p.graph(v,-a,a)}/>
        <Point xy={p.at(-a,v(a))} color={blue}/><Point xy={p.at(a,v(a))} color={blue}/>
        {!i&&<Stroke pts={[p.at(-a,0),p.at(a,0)]} color={gold}/>}
        <Point xy={p.at(0,0)} open={i===2} color={gold}/>
      </Chart>,
      caption:r`$f(-${f(a)})=f(${f(a)})=${f(v(a),4)}$`,
      note:['在区间内部，抛物线在零处有水平切线。改变区间长度，两端仍等高。','绝对值在内部的零点不可导。虽然两端等高，左右两段斜率都不为零。','挖掉零点后，函数连整个闭区间上的定义都缺了。两条保留下来的弧上找不到水平切线。'][i]
    }
  }),
  lagrange:scene('先减去弦，再找水平切线',[range('右端点 b',.4,3,2,.1),modes('观察对象',['原图','减去弦'])],(b,i)=>{
    const p=plane(0,b,-b*b/3,b*b*1.09),v=(x:number)=>x*x-i*b*x,c=b/2
    return {
      desc:'抛物线上一条切线平行于端点弦，减去弦的高度后就成了水平切线。',
      plot:<Chart p={p} x={[0,c,b]} y={[b*b]}>
        <Stroke pts={p.graph(v)}/>
        <Stroke pts={[p.at(0,0),p.at(b,v(b))]} color={blue} dash/>
        <Tangent p={p} x={c} y={v(c)} m={i?0:b} color={gold}/>
        <Point xy={p.at(c,v(c))} color={gold}/><Point xy={p.at(b,v(b))} color={blue}/>
      </Chart>,
      caption:i?r`$F'(${f(c)})=0$`:r`$f'(${f(c)})=k= ${f(b)}$`,
      note:r`对 $f(x)=x^2$，弦的方程为 $y=${f(b)}x$。`+(i?'新函数 $F=x^2-bx$ 两端同为零，驻点在中点。':'橙色切线与蓝色虚线平行。一般函数的中值点未必是区间中点。')
    }
  }),
  cauchy:scene('为什么必须找同一个时刻',range('行程终点时刻 T',1,6,3,.5),t=>{
    // f(t)=t², g(t)=t³. g' is nonzero inside the interval.
    return {
      board:<Table columns={['比较目标','全过程平均','匹配时刻']} rows={[
        ['路程变化率',f(t),f(t/2)],
        ['耗能变化率',f(t*t),f(t/Math.sqrt(3),5)],
        ['路程 / 耗能',f(1/t,5),f(2*t/3,5)]
      ]} active={2}/>,
      caption:r`$\dfrac{f'(\xi)}{g'(\xi)}=\dfrac{2}{3\xi}=\dfrac1{${f(t)}}$`,
      note:r`设 $f(t)=t^2$，$g(t)=t^3$，从零出发。前两行分别匹配，时刻为 $T/2$ 和 $T/\sqrt3$。若要在同一时刻匹配比值，解得 $\xi=2T/3$。`
    }
  }),
  'taylor-bound':scene('一次近似最多会差多少',range('估计点 x',-1,1,.7,.05),x=>{
    const p=plane(-1.1,1.1,0,3.1),v=Math.exp(x),err=v-1-x,b=Math.max(1,v)*x*x/2
    return {
      desc:'比较指数函数、原点切线与按二阶导数给出的余项上界。',
      point:p.readX,
      plot:<Chart p={p} x={[-1,-.5,0,.5,1]} y={[1,2,3]}>
        <Stroke pts={p.graph(Math.exp)}/><Stroke pts={p.graph(t=>1+t)} color={blue}/>
        <Stroke pts={[p.at(x,1+x),p.at(x,1+x+b)]} color={gold} width={3}/>
        <Point xy={p.at(x,v)}/><Point xy={p.at(x,1+x)} color={blue}/>
      </Chart>,
      legend:<><Key>指数</Key><Key color={blue}>一次近似</Key><Key color={gold}>误差界</Key></>,
      caption:r`实际误差约 $${f(err,6)}$，上界约 $${f(b,6)}$`,
      note:r`沿途 $e^\xi$ 的上界可取 $${x>0?'e^{'+x+'}':'1'}$，再乘 $x^2/2$。正负方向都高于切线，但取上界的端点不同。`
    }
  }),
  monotone:scene('能跨过断点比较递减吗',[range('左点的绝对值 a',.5,2.5,1,.1),modes('取点',['跨过零','都在负半轴'])],(a,i)=>{
    const p=plane(-3,3,-4.2,4.2),v=(x:number)=>1/x,x=-a,y=i?-a/2:a
    return {
      desc:'双曲线的两支各自递减。在同一支上和跨支取两个点，观察函数值的大小关系。',
      plot:<Chart p={p} x={[-2,-1,0,1,2]} y={[-4,-2,2,4]}>
        <Stroke pts={p.graph(v,-3,-.18)}/><Stroke pts={p.graph(v,.18,3)}/>
        <Guideline pts={[p.at(x,0),p.at(x,v(x)),p.at(y,v(y)),p.at(y,0)]} color={gold}/>
        <Point xy={p.at(x,v(x))} color={blue}/><Point xy={p.at(y,v(y))} color={gold}/>
      </Chart>,
      caption:r`$f(${f(x)})${i?'>':'<'} f(${f(y)})$`,
      note:i?'两点之间每一处都能求导，且 $f\\prime<0$，所以后面的函数值更小。':'两点中间有 $x=0$，不能对这一整段套用中值定理。两边导数都为负，右边的点仍比左边高。'
    }
  }),
  extrema:scene('零点附近，首个非零项是奇次还是偶次',[range('指数 m',2,9,4),modes('首项系数',['正','负'])],(m,i)=>{
    const p=plane(-1.1,1.1,-1.3,1.3),v=(x:number)=>(i?-1:1)*x**m
    return {
      desc:'以零为驻点，展示不同幂次正负号对驻点两侧函数值的影响。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <Stroke pts={p.graph(v)}/><Point xy={p.at(0,0)}/>
        {[-.9,.9].map(x=><g key={x}><Stroke pts={[p.at(x,0),p.at(x,v(x))]} color={gold}/><Point xy={p.at(x,v(x))} color={gold}/></g>)}
      </Chart>,
      caption:'原点是'+(m%2?'驻点，左右函数值异号':i?'极大值点':'极小值点'),
      note:r`取 $f(x)=${i?'-':''}x^{${m}}$。当 $x$ 从负变正时，`+(m%2?'首项变号，故这里没有极值。':'首项不变号。')+(m>2?'这里二阶导数也是零，须继续检查。':'这里二阶导数已足够判断。')
    }
  }),
  concavity:scene('斜率同号，也能改变弯曲方向吗',[range('切点 x',-1,1,-.55,.05),modes('曲线',['三次幂','四次幂'])],(x,i)=>{
    const p=plane(-1.15,1.15,-1.24,1.24,true),k=i?4:3,m=k*x**(k-1),n=k*(k-1)*x**(k-2)
    return {
      desc:'改变切点，比较一阶和二阶导数在原点两侧的变化。',
      point:p.readX,
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <Stroke pts={p.graph(t=>t**k)}/><Tangent p={p} x={x} y={x**k} m={m} color={gold}/>
        <Point xy={p.at(x,x**k)} color={gold}/>
      </Chart>,
      caption:r`$f'\approx ${f(m)}$，$f''=${f(n,4)}$`,
      note:i?'四次幂在零处取得极小值。二阶导数在零点两侧都是正数，所以零点不是拐点。':'三次幂的斜率从不为负。向右移动时，斜率先减小再增大，原点是拐点。'
    }
  }),
  asymptote:scene('比值趋于 1，差值也会趋零吗',[range('取 x = 10ⁿ 的 n',1,6,3),modes('比较对象',['加根号 x','加 2 再加倒数'])],(n,i)=>{
    const row=(j:number)=>{
      const x=10**j,b=i?2+1/x:Math.sqrt(x)
      return [x,f(1+b/x,7),f(b,6)]
    }
    return {
      board:<Table columns={['x','$f(x)/x$','$f(x)-x$']} rows={seq(6,1).map(row)} active={n-1}/>,
      caption:i?'斜率为 1，截距趋于 2':'斜率候选为 1，截距没有有限极限',
      note:i?r`$f(x)=x+2+1/x$。减去 $x+2$ 后只剩 $1/x$，在正无穷处渐近线成立。`:r`$f(x)=x+\sqrt x$。比值的误差 $1/\sqrt x$ 越来越小，高度差 $\sqrt x$ 却越来越大。`
    }
  }),
  sketch:scene('分三步画出两支曲线',modes('作图顺序',['定边界','找极值','补齐曲线'],2),i=>{
    const p=plane(-5,5,-6,6),v=(x:number)=>x+1/x
    return {
      desc:'根据奇函数对称性、渐近线和导数符号补全函数 x 加 x 的倒数的图像。',
      plot:<Chart p={p} x={[-5,-1,1,5]} y={[-4,-2,2,4]}>
        <Stroke pts={p.graph(x=>x)} color={blue} dash/>
        <Guideline pts={[p.at(0,-6),p.at(0,6)]} color={gold}/>
        {[-1,1].map(s=><g key={s}>
          {i===2&&<Stroke pts={p.graph(v,s*.14,s*5,180)}/>}
          {i>0&&<><Stroke pts={[p.at(s-.6,s*2),p.at(s+.6,s*2)]} color={gold}/><Point xy={p.at(s,s*2)}/></>}
        </g>)}
      </Chart>,
      caption:['先画 x = 0 和 y = x','标出 (−1, −2) 和 (1, 2)','关于原点中心对称'][i],
      note:[r`$x\to0$ 时倒数占主导。走向无穷远时，差 $f(x)-x=1/x$ 消失。`,r`由 $f'=1-1/x^2$，右支先减后增，左支先增后减。在横坐标为正负 1 处画水平短线。`,r`$f''=2/x^3$ 在正半轴为正、负半轴为负。保持各支的弯曲方向，不要跨过零点连线。`][i]
    }
  }),
  roots:scene('水平线能穿过三次曲线几次',range('水平线高度 k',-4,4,.8,.1),k=>{
    const p=plane(-2.38,2.38,-5.2,5.2),v=(x:number)=>x**3-3*x,roots:number[]=[]
    for(const [a,b] of [[-2.38,-1],[-1,1],[1,2.38]]){
      if((v(a)-k)*(v(b)-k)>0)continue
      let l=a,u=b
      for(let i=0;i<45;i++){const m=(l+u)/2;if((v(l)-k)*(v(m)-k)<=0)u=m;else l=m}
      const root=(l+u)/2
      if(roots.every(t=>Math.abs(t-root)>1e-6))roots.push(root)
    }
    return {
      desc:'水平线与三次曲线的交点在局部最高和最低高度发生个数变化。',
      point:(_,y)=>p.readY(y),
      plot:<Chart p={p} x={[-2,-1,0,1,2]} y={[-4,-2,2,4]}>
        <Stroke pts={p.graph(v)}/>
        <Stroke pts={[p.at(-2.38,k),p.at(2.38,k)]} color={blue}/>
        {[-1,1].map(x=><Guideline key={x} pts={[p.at(x,0),p.at(x,v(x))]}/>)}
        {roots.map(x=><Point key={x} xy={p.at(x,k)} color={gold} r={4.6}/>)}
      </Chart>,
      caption:r`$x^3-3x=${f(k)}$ 有 ${roots.length} 个不同实根`,
      note:'根约为 '+roots.map(x=>f(x,4)).join('、')+'。'+(roots.length===2?'水平线在一个极值处相切，那里是重根，按不同实根只计一次。':'导数只在正负 1 处为零，划出三个单调区间。把水平线移过高度 ±2 观察交点数。')
    }
  }),
  inequality:scene('对数曲线总在切线下方吗',[range('取点 x',.1,4,2.4,.05),modes('观察对象',['函数与切线','作差'])],(x,i)=>{
    const p=plane(0,4.1,i?-.25:-2.5,i?1.8:3.2),g=(t:number)=>t-1-Math.log(t)
    return {
      desc:'对数函数与它在一处的切线只在切点重合。作差后，最小值恰好为零。',
      point:p.readX,
      plot:<Chart p={p} x={[0,1,2,3,4]} y={i?[.5,1,1.5]:[-2,-1,1,2,3]}>
        <Stroke pts={p.graph(i?g:Math.log,.05,4.1)}/>
        {!i&&<Stroke pts={p.graph(t=>t-1)} color={blue}/>}
        <Stroke pts={[p.at(x,i?0:Math.log(x)),p.at(x,i?g(x):x-1)]} color={gold} width={3}/>
        <Point xy={p.at(1,0)}/>
      </Chart>,
      caption:r`$x-1-\ln x\approx ${f(g(x),6)}$`,
      note:i?'从左到右移动，差先减小后增大。用导数 $(x-1)/x$ 可证明最小值在 1 处。':'橙色线段是切线高度减曲线高度。猜出等号点后切到作差，核对这个猜想。'
    }
  }),
  optimization:scene('同样长的围栏，怎样围得最大',range('垂直墙面的边长 x',.1,5.9,2,.1),x=>{
    const b=12-2*x,a=x*b
    return {
      desc:'紧贴墙面围一个矩形，相邻两边同长，另一边长随之缩短。虚框是面积最大的方案。',
      plot:<>
        <path d="M20 37H316" stroke={muted} strokeWidth={6}/>
        <Label at={[168,23]}>墙面不计入 12 米</Label>
        <rect x={102} y={37} width={132} height={66} fill="none" stroke={blue} strokeDasharray="4 3"/>
        <rect x={168-b*11} y={37} width={b*22} height={x*22} fill={green} opacity=".2"/>
        <Stroke pts={[[168-b*11,37],[168-b*11,37+x*22],[168+b*11,37+x*22],[168+b*11,37]]}/>
        <Label at={[168,57+x*22]} color={green}>{f(b)} 米</Label>
        <Label at={[Math.min(309,201+b*11),39+x*11]}>{f(x)} 米</Label>
      </>,
      legend:<Key color={blue} dash>最大面积方案</Key>,
      caption:r`$A=${f(x)}\times ${f(b)}=${f(a)}$ 平方米`,
      note:r`由 $A=18-2(x-3)^2$，此时比最大值少 $${f(18-a)}$ 平方米。`+(x===3?'矩形的长是宽的两倍。':'试取关于 3 对称的两个长度，比较面积。')
    }
  }),
  curvature:scene('同一段路，半径越大转得越少',range('圆半径 R',1,3,1.5,.05),a=>{
    const t=1.5/a,o=site(114,174),b=o(a*50,t)
    return {
      desc:'让弧长保持一点五，比较运动方向在起点与终点之间转过的角度。',
      plot:<>
        <Guideline pts={[o(a*50,0),o(0,0),b]}/>
        <Stroke pts={trace(64,v=>o(a*50,v*t))} width={4}/>
        <Stroke pts={trace(30,v=>o(23,v*t))} color={gold}/>
        <Arrow a={o(a*50,0)} b={[114+a*50,135]} color={blue}/>
        <Arrow a={b} b={[b[0]-39*Math.sin(t),b[1]-39*Math.cos(t)]} color={blue}/>
        <Point xy={b}/><Label at={[114+25*a,194]}>R = {f(a)}</Label>
        <Label at={[75,54]} color={gold}>转角 {f(t)} 弧度</Label>
      </>,
      caption:r`$\kappa=\dfrac{\Delta\alpha}{\Delta s}=\dfrac1R\approx ${f(1/a,4)}$`,
      note:'沿绿弧走 1.5 个长度单位。两支箭头是首尾切向，同样走这么远，半径越小，方向变化越快。'
    }
  }),
} satisfies Collection
