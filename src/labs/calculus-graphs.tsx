import {Plane,Tangent,Integral,Spot,blue,gold,mint,rectangleSum} from './Graphs'
import {format as fmt,tex as r,arc,list,PI,type Outputs as ViewValues} from './common'
import {Curve,Line,Poly,type Diagram,pos,rad} from './draw'

export const calculusGraphs:Record<string,Diagram>={
  tangent:{
    formula:r`f(x)=x^2,\quad k_h=\frac{f(1+h)-f(1)}{h}=2+h\quad (h\ne0)`,
    task:'拖动金色点，比较从左、从右靠近时的斜率。试着让割线与蓝色切线看上去重合。',
    inputs:[['h','横坐标增量',-1.8,1.8,.01,1.25]],
    presets:[['从左侧逼近',[-.18]],['从右侧逼近',[.03]],['两点重合',[0]]],
    scrub:u=>[[0,-2.15+5.55*u-1]],
    render:h=>({
      picture:<Tangent h={h} height={287}/>,
      values:[['割线斜率',h?2+h:'两点重合',gold],['切线斜率',2,blue],['斜率差的绝对值',h?Math.abs(h):'差商无定义']],
      why:h?'先把分子展开成 $2h+h^2$。在 $h$ 非零时可以除以 $h$，剩下的 $2+h$ 在两侧都趋向 2。切线过 $(1,1)$，所以方程是 $y=2x-1$。':'当 $h=0$ 时，两点都在 $(1,1)$，原差商是 $0/0$。切线的斜率 2 来自附近割线斜率的极限，不能直接把零代入差商。'
    })
  },
  riemann:{
    formula:r`S_n=\sum_{k=1}^n \left(\frac{3k}{n}\right)^2\frac3n,\quad \int_0^3x^2\,dx=9`,
    task:'将矩形个数扩大到原来的两倍，观察多算的面积是否也大约减半。',
    inputs:[['n','矩形个数',1,120,1,7]],presets:[['粗分',[3]],['加倍',[14]],['细分',[100]]],
    render:n=>({picture:<Integral n={n} height={275}/>,values:[['右端点和',rectangleSum(n),gold],['曲边面积',9,mint],['多算的面积',rectangleSum(n)-9]],
      why:r`每段宽 $3/n$。由于 $x^2$ 在 $[0,3]$ 上递增，右端点是这段最高的位置，每个矩形都偏大。
$$S_n=9+\frac{27}{2n}+\frac{9}{2n^2}$$
误差的主要部分与 $1/n$ 成正比。要是换成递减函数，右端点和就会偏小。`})
  },
  approach:{
    formula:r`\sin x\sim x,\quad x-\sin x\sim\frac{x^3}{6}\quad(x\to0)`,
    task:'在图中移动观察点。先看两个函数多接近，再看它们的差除以三次方后接近什么数。',
    inputs:[['x','观察点',-2,2,.01,.95]],presets:[['减小十倍',[.1]],['靠近原点',[.01]],['换到左侧',[-.2]]],
    scrub:u=>[[0,-2.3+4.6*u]],
    render:x=>({
      picture:<Plane xrange={[-2.3,2.3]} yrange={[-1.6,1.6]} xt={.5} yt={.5} height={285} label="正弦与直线在零点附近相切">{w=><>
        <Curve w={w} lo={-2.3} hi={2.3} f={z=>z} color={blue}/>
        <Curve w={w} lo={-2.3} hi={2.3} f={Math.sin}/>
        <Line w={w} a={[x,x]} b={[x,Math.sin(x)]} width={4}/>
        <Spot w={w} u={x} v={x} color={blue}/><Spot w={w} u={x} v={Math.sin(x)}/>
        <text x="353" y="36" fill={mint}>sin x</text><text x="284" y="54" fill={blue}>x</text>
      </>}</Plane>,
      values:[['sin x / x',x?Math.sin(x)/x:'未定义',mint],['x − sin x',x-Math.sin(x),gold],['差除以 x³',x?(x-Math.sin(x))/x**3:'未定义']],
      why:r`等价说明的是比值趋近 1。两项相减时，一次项恰好抵消。如果把 $\sin x$ 全部换成 $x$，分子就被写成 0，三次项信息也丢了。
$$\sin x=x-\frac{x^3}{6}+o(x^3),\qquad\lim_{x\to0}\frac{x-\sin x}{x^3}=\frac16$$`
    })
  },
  'series-plot':{
    formula:'',task:'从零点附近移向远处。更换函数后，观察相同阶数的误差，尤其留意对数函数在 1 右侧的情形。',
    inputs:[['f','函数编号',1,3,1,1],['n','保留最高阶数',1,14,1,3],['x','观察点',-.9,3,.05,1.8]],
    presets:[['正弦',[1,5,2.5]],['指数',[2,5,1.8]],['对数 · 区间内',[3,6,.7]],['对数 · 区间外',[3,10,1.4]]],
    scrub:u=>[[2,-1.35+4.65*u]],
    render:(kind,n,x)=>{
      const f=[Math.sin,Math.exp,Math.log1p][kind-1]
      const polynomial=(x:number)=>{
        let term=1,sum=kind===2?1:0
        for(let i=1;i<=n;i++){
          term*=x/i
          sum+=kind===1?(i%2?term*(i%4===1?1:-1):0):kind===2?term:(-1)**(i-1)*x**i/i
        }
        return sum
      }
      return {
        formula:[r`f(x)=\sin x,\quad P_n(x)=\sum_{2k+1\le n}\frac{(-1)^kx^{2k+1}}{(2k+1)!}`,
          r`f(x)=e^x,\quad P_n(x)=\sum_{k=0}^n\frac{x^k}{k!}`,r`f(x)=\ln(1+x),\quad P_n(x)=\sum_{k=1}^n(-1)^{k-1}\frac{x^k}k`][kind-1],
        picture:<Plane xrange={[-1.35,3.3]} yrange={kind===2?[-3,23]:[-2.4,2.4]} xt={.5} yt={kind===2?5:1} height={285} label="函数图像与零点附近的泰勒多项式图像">{w=><>
          <Curve w={w} lo={-1.35} hi={3.3} f={f}/><Curve w={w} lo={-1.35} hi={3.3} f={polynomial} color={gold} dash/>
          <Line w={w} a={[x,f(x)]} b={[x,polynomial(x)]} color={blue} width={3}/>
          <Spot w={w} u={x} v={f(x)}/><Spot w={w} u={x} v={polynomial(x)} color={gold}/>
        </>}</Plane>,
        values:[['原函数',f(x),mint],['泰勒多项式',polynomial(x),gold],['绝对误差',Math.abs(f(x)-polynomial(x)),blue]] as ViewValues,
        why:'函数编号 1、2、3 依次对应正弦、指数、自然对数。多项式在原点与函数的前 '+n+' 阶导数一致。'+
          (kind===1?'正弦的偶次项都是 0，从奇数阶加到下一偶数阶不会改变曲线。':kind===2?'这里指数函数的每阶导数在原点都等于 1。对于固定的 x，继续增加 n，误差最终趋于 0。':r`对数的展开在 $-1<x\le1$ 时才收敛到原函数。即使 $x>1$ 时原函数存在，增加阶数也不能保证逼近。`),
        note:'纵轴范围有限，近似曲线超出绘图区时，仍可通过数值比较。'
      }
    }
  },
  mean:{
    formula:r`f(x)=x^3,\quad 3\xi^2=\frac{b^3-a^3}{b-a}=a^2+ab+b^2`,
    task:'把两个端点移到原点两边，再把它们移到同一侧。满足中值定理的点一定只有一个吗？',
    inputs:[['a','左端点',-2,1.7,.1,-1.5],['b','右端点',-1.7,2,.1,1.5]],
    presets:[['两个中值点',[-1.5,1.5]],['正半轴',[.3,1.5]],['端点不是中值点',[-.9,1.8]]],
    render:(x,y)=>{
      const [a,b]=[Math.min(x,y),Math.max(x,y)],k=a*a+a*b+b*b,q=Math.sqrt(k/3)
      const roots=[-q,q].filter(z=>z>a+1e-10&&z<b-1e-10)
      return {
        picture:<Plane height={278} xrange={[-2.3,2.3]} yrange={[-9.5,9.5]} xt={.5} yt={3} label="三次函数上一条弦及与它平行的切线">{w=><>
          {roots.map(z=><g key={z}><Curve w={w} lo={-2.3} hi={2.3} steps={1} f={s=>z**3+k*(s-z)} color={blue} dash/><Spot w={w} u={z} v={z**3} color={blue} label="ξ"/></g>)}
          <Curve w={w} lo={-2.3} hi={2.3} f={s=>s**3}/>
          <Line w={w} a={[a,a**3]} b={[b,b**3]} width={2.5}/>
          {[a,b].map((u,i)=><Spot key={i} w={w} u={u} v={u**3} color={gold}/>)}
        </>}</Plane>,
        values:[['区间','['+fmt(a)+', '+fmt(b)+']'],['弦斜率',a===b?'无定义':k,gold],['满足条件的 ξ',roots.map(x=>fmt(x)).join('，')||'无',blue]],
        why:a===b?'两端点重合，没有非退化区间。请移动一个端点。':r`先核对闭区间连续和开区间可导。解斜率方程得到 $\xi=\pm\sqrt{(a^2+ab+b^2)/3}$，最后必须筛去端点和区间外的根。本例有 `+roots.length+' 个符合条件的点。定理只保证至少存在一个。',
        note:x>y?'端点次序已对调，图中按从小到大取区间。':undefined
      }
    }
  },
  order:{
    formula:r`\int_0^1\!\int_{x^2}^x f\,dy\,dx=\int_0^1\!\int_y^{\sqrt y}f\,dx\,dy`,
    task:'沿水平方向和竖直方向各切一刀。写出两段的起点与终点，再决定内积分上下限。',
    inputs:[['x','竖切位置',0,1,.01,.62],['y','横切位置',0,1,.01,.31]],
    presets:[['竖切最长',[.5,.5]],['横切最长',[.7,.25]],['靠近交点',[.96,.9]]],
    scrub:(u,v)=>[[0,-.38+1.76*u],[1,1.1-1.28*v]],
    render:(x,y)=>({
      picture:<Plane xrange={[-.38,1.38]} yrange={[-.18,1.1]} height={320} xt={.25} yt={.25} label="区域位于 y=x 与 y=x² 之间，展示两种切片">{w=><>
        <Poly w={w} points={arc(0,1,90).map(z=>[z,z*z])} fill width={1.8}/>
        <Curve w={w} lo={-.2} hi={1.08} f={z=>z}/><Curve w={w} lo={-.28} hi={1.08} f={z=>z*z}/>
        <Line w={w} a={[x,0]} b={[x,x*x]} dash/><Line w={w} a={[x,x*x]} b={[x,x]} width={4}/>
        <Line w={w} a={[0,y]} b={[y,y]} color={blue} dash/><Line w={w} a={[y,y]} b={[Math.sqrt(y),y]} color={blue} width={4}/>
        <text x={w.x(.3)} y={w.y(.62)} fill={mint}>y = x</text><text x={w.x(.87)} y={w.y(.45)} fill={mint}>y = x²</text>
      </>}</Plane>,
      values:[['竖切 · y 范围',fmt(x*x)+' → '+fmt(x),gold],['横切 · x 范围',fmt(y)+' → '+fmt(Math.sqrt(y)),blue],['区域面积','1 / 6',mint]],
      why:r`两曲线交于 $(0,0)$ 和 $(1,1)$。固定 $x$，从下往上先遇到抛物线，再遇到直线。固定 $y$，从左往右先遇到直线，再遇到抛物线的右支。
令 $f=1$，两种写法都能算出面积 $1/2-1/3=1/6$。换序时只改限和微分次序，函数的变量关系不变。`
    })
  },
  polar:{
    formula:r`\Delta S=\frac{(r+\Delta r)^2-r^2}2\Delta\theta,\quad dS=r\,dr\,d\theta`,
    task:'金色小块用内弧长乘径向宽度近似扇环面积。减小径向宽度，看看近似值何时足够接近。',
    inputs:[['r','内半径',0,2,.05,1.4],['\\Delta r','径向增量',.05,1,.05,.6],['\\theta','起始角（度）',0,300,5,20],['\\Delta\\theta','角增量（度）',5,60,5,35]],
    presets:[['靠近极点',[0,.4,5,50]],['细分',[1.4,.05,20,10]],['半径加倍',[2,.2,110,25]]],
    render:(a,h,t,d)=>{
      const s=rad(t),b=rad(d),phi=arc(s,s+b,60)
      const area=h*b*(a+h/2),approx=h*b*a
      const wbox=(k:number,v:number)=>[k*Math.cos(s)-v*Math.sin(s),k*Math.sin(s)+v*Math.cos(s)]
      return {
        picture:<Plane height={300} xrange={[-5.5,5.5]} yrange={[-3.75,3.75]} xt={1} yt={1} label="扇环的精确面积和用内半径近似的矩形">{w=><>
          {[a,a+h].map(k=><Poly key={k} w={w} points={arc(0,2*PI,160).map(v=>pos(k,v))} dash color={blue} width={1}/>)}
          <Poly w={w} points={[pos(a,s),[0,0],pos(a,s+b)]} color={blue} dash width={1.4}/>
          <Poly w={w} points={[...phi.map(v=>pos(a+h,v)),...phi.reverse().map(v=>pos(a,v))]} fill/>
          <Poly w={w} points={[wbox(a,0),wbox(a+h,0),wbox(a+h,a*b),wbox(a,a*b)]} color={gold} dash fill/>
        </>}</Plane>,
        values:[['扇环面积',area,mint],['矩形近似',approx,gold],['角增量（弧度）',b]],
        why:r`图中用度调整角度，计算先转为弧度。弧长随半径按比例增加，因此积分时要乘 $r$。用内半径估计少算了 $\frac12(\Delta r)^2\Delta\theta$，当前差为 `+fmt(area-approx)+'。'+(a===0?'在极点，内弧长为零，有限小块仍有面积。':'')
      }
    }
  },
  'multi-limit':{
    formula:'',task:'先试两条直线，再换到第二个函数。即使所有直线给出的极限相同，也可能有一条曲线推翻它。',
    inputs:[['f','函数编号',1,2,1,1],['k','直线斜率',-3,3,.1,1],['t','取点横坐标',.01,1,.01,.55]],
    presets:[['沿 x 轴',[1,0,.4]],['沿 y = x',[1,1,.4]],['直线都趋零',[2,1,.08]],['改用抛物线',[2,-.5,.02]]],
    scrub:u=>[[2,-1.65+3.3*u]],
    render:(m,k,t)=>{
      const f=(x:number,y:number)=>{const a=m===1?x:x*x;return a*y/(a*a+y*y)}
      const straight=(s:number)=>f(s,k*s),bent=(s:number)=>f(s,s*s)
      const result=m===1?k/(1+k*k):0
      return {
        formula:m===1?r`f(x,y)=\frac{xy}{x^2+y^2},\quad y=kx\;\text{或}\;y=x^2`:r`f(x,y)=\frac{x^2y}{x^4+y^2},\quad y=kx\;\text{或}\;y=x^2`,
        picture:<Plane height={306} xrange={[-1.65,1.65]} yrange={[-1.15,1.15]} xt={.5} yt={.5} label="沿蓝色直线与金色抛物线趋近原点">{w=><>
          <Curve w={w} lo={-1.65} hi={1.65} f={z=>k*z} color={blue}/>
          <Curve w={w} lo={-1.1} hi={1.1} f={z=>z*z} color={gold}/>
          <Line w={w} a={[t,Math.min(0,k*t)]} b={[t,Math.max(k*t,t*t)]} color={mint} dash/>
          <Spot w={w} u={t} v={k*t} color={blue}/><Spot w={w} u={t} v={t*t} color={gold}/>
          <circle cx={w.x(0)} cy={w.y(0)} r="5" fill="var(--plot-bg)" stroke={mint} strokeWidth="2"/>
        </>}</Plane>,
        values:[['直线路径值',straight(t),blue],['抛物线路径值',bent(t),gold],['二元极限','不存在']],
        why:m===1?r`沿 $y=kx$，只要 $x\ne0$，函数值恒为 $k/(1+k^2)$。取 $k=0$ 得 0，取 $k=1$ 得 $1/2$。两个极限不同，就足以否定二元极限。`:
        r`沿任意固定的直线 $y=kx$，当 $k\ne0$ 时得到 $kx/(x^2+k^2)\to0$，而沿两条坐标轴函数也为 0。可是沿 $y=x^2$ 却恒等于 $1/2$。只验证直线不能证明极限存在。`,
        table:{head:['横坐标','直线','抛物线'],rows:[...list(4).map(i=>{const z=t/10**i;return [z,straight(z),bent(z)]}),['趋近 0 时',result,m===1?0:.5]]}
      }
    }
  },
  slope:{
    formula:r`y'=x-y,\quad y(0)=b,\quad y=x-1+(b+1)e^{-x}`,
    task:'先固定初值，把步数从 3 增到 30。再把初值调到 −1，看欧拉法为什么这次会精确。',
    inputs:[['b','初值',-1.5,2,.1,1.5],['n','步数',2,60,1,6]],
    presets:[['大步前进',[1.5,2]],['小步前进',[1.5,30]],['沿直线解',[-1,3]]],
    render:(b,n)=>{
      const h=3/n,f=(x:number)=>x-1+(b+1)*Math.exp(-x)
      const points=[[0,b]]
      for(let j=1;j<=n;j++){
        const [x,y]=points[j-1]
        points.push([j*h,y+h*(x-y)])
      }
      return {
        picture:<Plane height={297} xrange={[-.38,3.35]} yrange={[-2.65,2.85]} xt={.5} yt={1} label="欧拉折线与精确解曲线，灰线表示局部方向">{w=><>
          <path d={arc(0,3.2,16).flatMap(x=>arc(-2.5,2.5,14).map(y=>{
            const d=x-y,s=7/Math.hypot(w.x(1)-w.x(0),d*(w.y(1)-w.y(0)))
            return 'M'+w.pt(x-s,y-s*d)+'L'+w.pt(x+s,y+s*d)
          })).join('')} stroke="var(--faint)" opacity=".6" strokeWidth="1.2"/>
          <Curve w={w} lo={0} hi={3.16} f={f}/>
          <Poly w={w} points={points} color={gold} dash/>
          {points.map(([x,y],i)=><circle key={i} cx={w.x(x)} cy={w.y(y)} r={n>25?1.8:3} fill={gold}/>)}
          <Spot w={w} u={0} v={b} color={mint}/>
        </>}</Plane>,
        values:[['精确解 y(3)',f(3),mint],['欧拉近似',points[n][1],gold],['终点绝对误差',Math.abs(f(3)-points[n][1])<1e-14?0:Math.abs(f(3)-points[n][1])]],
        why:r`方向场的每条短线都给出局部斜率 $x-y$。用左端点的斜率走完一步，得到 $y_{k+1}=y_k+h(x_k-y_k)$，其中 $h=3/n$。
精确解可以把方程乘 $e^x$，凑成 $(ye^x)'=xe^x$ 再积分求得。当 $b=-1$ 时指数项消失，解恰好是直线。`
      }
    }
  },
  sums:{
    formula:r`S_n=1+q+\cdots+q^{n-1},\quad S_n=\frac{1-q^n}{1-q}\;(q\ne1)`,
    task:'把公比放在 −1 两边比较。每个点代表前 n 项之和，考察它是否趋近同一个数。',
    inputs:[['q','公比',-1.2,1.2,.05,-.7],['n','项数',2,36,1,12]],
    presets:[['单调收敛',[.8,25]],['振荡收敛',[-.9,24]],['两值振荡',[-1,11]],['发散',[1.1,20]]],
    render:(q,n)=>{
      const f=(j:number)=>q===1?j:(1-q**j)/(1-q),pts=list(n).map(i=>[i+1,f(i+1)])
      const converge=Math.abs(q)<1,limit=converge?1/(1-q):0
      const lo=Math.min(-.05,...pts.map(a=>a[1])),hi=Math.max(1,limit,...pts.map(a=>a[1]))
      const tick=10**Math.floor(Math.log10((hi-lo)/3)),dy=Math.ceil((hi-lo)/(4*tick))*tick
      return {
        picture:<Plane height={274} xrange={[-.13*n,n*1.12]} yrange={[lo-(hi-lo)*.18,hi+(hi-lo)*.17]} xt={Math.ceil(n/6)} yt={dy} axisNames={['n','Sₙ']} label="等比级数的部分和与收敛值">{w=><>
          {converge&&<Line w={w} a={[0,limit]} b={[n*1.08,limit]} dash/>}
          <Poly w={w} points={pts} width={1.6}/>
          {pts.map(([x,y])=><circle key={x} cx={w.x(x)} cy={w.y(y)} r="3" fill={mint}/>)}
        </>}</Plane>,
        values:[['当前部分和',f(n),mint],['无穷和',converge?limit:'发散',gold],['第 n 项',q**(n-1)]],
        why:converge?r`因为 $|q|<1$，所以 $q^n\to0$。部分和趋向 $1/(1-q)$，尾和为 $q^n/(1-q)$。`+(q<0?'公比为负时，部分和交替落在极限的两侧。':''):
          q===-1?'部分和在 1 和 0 之间交替，虽然始终有界，却没有极限。':q===1?'此时每一项都是 1，前 n 项之和就是 n。不能在分母为 0 的公式中代入 q=1。':'单项的绝对值不断增大，通项不趋于零，级数发散。'
      }
    }
  },
  fourier:{
    formula:r`S_m(x)=\frac4\pi\sum_{k=1}^m\frac{\sin((2k-1)x)}{2k-1}`,
    task:'观察原点两侧。增加谐波个数后，最高的过冲会消失吗？再把取值点调到跳跃点上。',
    inputs:[['m','奇次谐波数',1,30,1,5],['x','观察点（弧度）',-3.14,3.14,.01,.25]],
    presets:[['一个谐波',[1,1]],['逼近跳跃',[10,.16]],['跳跃点',[25,0]]],
    scrub:u=>[[1,-3.6+7.2*u]],
    render:(m,x)=>{
      const approx=(z:number)=>{
        let v=0
        for(let k=1;k<=m;k++)v+=Math.sin((2*k-1)*z)/(2*k-1)
        return v*4/PI
      }
      return {
        picture:<Plane height={268} xrange={[-3.6,3.6]} yrange={[-1.6,1.6]} xt={1} yt={.5} label="周期方波、有限个奇次正弦谐波与跳跃附近的过冲">{w=><>
          <Line w={w} a={[-PI,-1]} b={[0,-1]} dash/><Line w={w} a={[0,1]} b={[PI,1]} dash/>
          <Curve w={w} lo={-PI} hi={PI} f={approx} steps={840}/>
          <Spot w={w} u={x} v={approx(x)}/>
        </>}</Plane>,
        values:[['部分和',approx(x),mint],['收敛到',Math.sign(x),gold],['右侧首峰',approx(PI/(2*m))]],
        why:r`这个 $2\pi$ 周期奇函数在 $(-\pi,0)$ 上为 $-1$，在 $(0,\pi)$ 上为 $1$。偶次谐波的系数为零。跳跃点收敛到左右极限的平均值 0。
导数的首个正零点为 $\pi/(2m)$。谐波越多，首峰越靠近原点，高度却不趋于 1，这就是吉布斯现象。`
      }
    }
  },
  slice:{
    formula:r`x^2+y^2+z^2\le R^2,\quad A(z)=\pi(R^2-z^2)`,
    task:'把截面从球心推向球顶，比较截面半径和下方体积的变化。圆盘在侧视图里显示为金色线段。',
    inputs:[['R','球半径',.5,3,.1,2],['z/R','相对高度',-1,1,.01,.35]],
    presets:[['赤道',[2,0]],['球顶',[2,1]],['下半球',[2,-.5]]],
    scrub:(_,v)=>[[1,1.35-2.7*v]],
    render:(R,p)=>{
      const z=R*p,b=R*Math.sqrt(1-p*p),A=PI*b*b
      const cap=PI*(R+z)**2*(2*R-z)/3,total=4*PI*R**3/3
      const a=Math.asin(p)
      return {
        picture:<Plane height={297} xrange={[-2*R,2*R]} yrange={[-1.35*R,1.35*R]} xt={R>1?1:.5} yt={R>1?1:.5} axisNames={['x','z']} label="球的轴截面与下方体积的侧视示意">{w=><>
          <Poly w={w} points={arc(0,2*PI,240).map(v=>pos(R,v))}/>
          <Poly w={w} points={arc(PI-a,2*PI+a,200).map(v=>pos(R,v))} fill width={0}/>
          <Line w={w} a={[-b,z]} b={[b,z]} width={3.6}/><Spot w={w} u={b} v={z} color={gold}/>
        </>}</Plane>,
        values:[['截面面积',A,gold],['下方体积',cap,mint],['整球体积',total]],
        why:r`横截圆盘的半径是 $\sqrt{R^2-z^2}$。从底部 $-R$ 积到当前高度 $z$，得到 $\pi(R+z)^2(2R-z)/3$。
柱坐标下，先在圆盘内积分 $r\,dr\,d\theta$ 就是截面面积。整球也可以用球坐标，体积元为 $\rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta$，范围为 $0\le\rho\le R$、$0\le\varphi\le\pi$、$0\le\theta\le2\pi$。`
      }
    }
  },
  supply:{
    formula:r`p(q)=a-bq,\quad C(q)=F+cq,\quad \Pi(q)=qp(q)-C(q)`,
    task:'逐渐提高单位成本，观察金色利润曲线的顶点如何向左移动。固定成本会改变最优产量吗？',
    inputs:[['a','需求截距',5,30,1,20],['b','需求斜率的绝对值',.5,3,.1,1],['c','单位成本',0,25,.5,4],['F','固定成本',0,80,1,20]],
    presets:[['盈利',[20,1,4,20]],['亏损最小',[20,1,4,75]],['边界最优',[15,1,18,10]]],
    render:(a,b,c,F)=>{
      const max=a/b,q=Math.max(0,(a-c)/(2*b))
      const revenue=(v:number)=>v*(a-b*v),cost=(v:number)=>F+c*v,profit=(v:number)=>revenue(v)-cost(v)
      const top=Math.max(cost(max),revenue(max/2))
      return {
        picture:<Plane height={279} xrange={[-.15*max,max*1.1]} yrange={[-1.2*top,top*1.21]} xt={Math.ceil(max/5)} yt={Math.ceil(top/3)} axisNames={['q','金额']} label="绿色收益、蓝色成本、金色利润及利润最大点">{w=><>
          <Curve w={w} lo={0} hi={max} f={revenue}/><Curve w={w} lo={0} hi={max} f={cost} color={blue}/>
          <Curve w={w} lo={0} hi={max} f={profit} color={gold}/>
          <Line w={w} a={[q,0]} b={[q,profit(q)]} dash/><Spot w={w} u={q} v={profit(q)} color={gold}/>
        </>}</Plane>,
        values:[['最优产量',q],['收益',revenue(q),mint],['总成本',cost(q),blue],['最大利润',profit(q),gold]],
        why:r`把产量看作连续变量，要求 $0\le q\le a/b$。利润的导数是 $a-c-2bq$，二阶导数为 $-2b<0$。`+
          (a>c?'内部驻点落在可行区间，就是最大值点。':'利润在区间上不增，应取左端点 0。')+'固定成本在零产量时也要承担，因此它使整条利润曲线上下移动，不改变最优产量。',
        note:profit(q)<0?'最大利润依旧小于 0，模型给出的是亏损最少的方案。':undefined
      }
    }
  }
}
