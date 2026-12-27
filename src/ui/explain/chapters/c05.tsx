import {scene,range,modes,plane,Stroke,Chart,Key,blue,gold,Point,f,r,seq,sum,Steps,Table,sign,Area,type Collection} from '../model'

export const examples={
  'integral-equation':scene('让代回去的积分等于原来的猜测',[range('猜一个积分值 C',0,3,1,.1),modes('乘在积分前的系数',['一半','四分之三','一倍'])],(c,i)=>{
    const a=[.5,.75,1][i],h=.5+a*c,ok=Math.abs(h-c)<1e-8
    const p=plane(0,3,0,3.5),fn=(x:number)=>.5+a*x
    return {
      desc:'横轴为假定的常数，纵轴为代入后算出的积分值。两条直线的交点使假设成立。',
      point:p.readX,
      plot:<Chart p={p} x={[0,1,2,3]} y={[1,2,3]} names={['C','积分']}>
        <Stroke pts={p.graph(x=>x)} color={blue} dash/>
        <Stroke pts={p.graph(fn)}/>
        <Stroke pts={[p.at(c,c),p.at(c,h)]} color={gold} width={3}/>
        <Point xy={p.at(c,c)} open color={blue}/><Point xy={p.at(c,h)} color={gold}/>
      </Chart>,
      legend:<><Key>代回的积分</Key><Key color={blue} dash>猜测值 C</Key></>,
      caption:r`$\int_0^1(x+${f(a*c)})\,dx=${f(h)}$`,
      note:r`取 $f(x)=x+${a===1?'':f(a)}C$。`+(ok?'当前点正好在两条线上，猜测满足原定义。':'积分比猜测'+(h>c?'大':'小')+' '+f(Math.abs(h-c))+'。'+(a===1?'两线平行，这个差永远消不掉。':'移动到交点，看看差能否变为零。'))
    }
  }),
  riemann:scene('换一个取样点，矩形和会怎样',[range('等分数 n',1,48,6),modes('取样点',['左端点','中点','右端点'],2)],(n,i)=>{
    const p=plane(0,1,0,1.1),v=(x:number)=>x*x,x=(j:number)=>(j+.5*i)/n
    const total=sum(seq(n).map(j=>v(x(j))))/n
    return {
      desc:'单位区间上的抛物线下方，用不同取样点决定每个矩形的高度。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        {seq(n).map(j=><g key={j}>
          <rect x={p.X(j/n)} y={p.Y(v(x(j)))} width={(p.right-p.left)/n} height={p.Y(0)-p.Y(v(x(j)))} fill={blue} fillOpacity=".19" stroke={blue} strokeWidth=".8"/>
          {n<=16&&<Point xy={p.at(x(j),v(x(j)))} r={3} color={gold}/>}
        </g>)}
        <Stroke pts={p.graph(v)}/>
      </Chart>,
      caption:r`矩形和约 $${f(total,6)}$，误差约 $${f(Math.abs(total-1/3),6)}$`,
      note:r`$f(x)=x^2$ 的精确积分是 $1/3$。`+['左端是每段最小值，矩形和偏小。','中点左边多出的面积抵去右边少算的一部分，误差随等分加密而迅速缩小。','右端是每段最大值，矩形和偏大。'][i]
    }
  }),
  newton:scene('把每一段的原函数增量接起来',range('单位区间段数 n',1,6,3),n=>{
    const F=(k:number)=>k*k
    return {
      board:<Table columns={['区间','增量','累加值']} rows={seq(n,1).map(k=>[r`$[${k-1},${k}]$`,r`$${F(k)}-${F(k-1)}=${2*k-1}$`,F(k)])} active={n-1}/>,
      caption:r`$\int_0^{${n}} 2x\,dx=F(${n})-F(0)=${n*n}$`,
      note:r`这里 $F=x^2$。每段长 1，右端的 $F$ 在下一行恰好变成要减去的左端。把各行相加，只有首尾的值保留下来。`
    }
  }),
  'integral-bound':scene('把粗略的上下界逐段收紧',[range('分段数 n',1,28,4),modes('显示范围',['上下界','只看上界','只看下界'])],(n,i)=>{
    const p=plane(0,1,0,2.15),v=(x:number)=>1+x*x
    const low=sum(seq(n).map(j=>v(j/n)))/n
    return {
      desc:'曲线上下用每一小段的最大与最小值作矩形包围，分段越细，界限越紧。',
      plot:<Chart p={p} x={[0,.5,1]} y={[1,2]}>
        {seq(n).map(j=><g key={j}>
          {(i===0?[1,0]:i===1?[1]:[0]).map(k=><rect key={k} x={p.X(j/n)} y={p.Y(v((j+k)/n))} width={(p.right-p.left)/n} height={p.Y(0)-p.Y(v((j+k)/n))} fill={k?gold:blue} fillOpacity={k?.24:.4} stroke={k?gold:blue} strokeWidth={.65}/>)}
        </g>)}
        <Stroke pts={p.graph(v)}/>
      </Chart>,
      legend:<><Key color={gold}>上界</Key><Key color={blue}>下界</Key></>,
      caption:r`下和约 $${f(low,5)}$，上和约 $${f(low+1/n,5)}$`,
      note:r`对 $1+x^2$，上和与下和的差刚好是 $1/${n}$。因为相邻小段首尾相接，高度差加完只剩 $f(1)-f(0)=1$。`
    }
  }),
  'mean-integral':scene('权重偏向右端，平均高度怎么变',range('权重 xᵏ 的指数 k',0,8,0),k=>{
    const h=(k+1)/(k+3),x=Math.sqrt(h),p=plane(0,1,0,1.1)
    return {
      desc:'抛物线的加权平均高度，权重向右端集中时，代表平均高度的点也向右移动。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <Area p={p} a={0} b={1} top={t=>t**k} color={blue}/>
        <Stroke pts={p.graph(t=>t**k)} color={blue} width={1.5} dash/>
        <Stroke pts={p.graph(t=>t*t)}/>
        <Stroke pts={[p.at(0,h),p.at(1,h)]} color={gold}/>
        <Point xy={p.at(x,h)} color={gold}/>
      </Chart>,
      legend:<><Key>曲线 y = x²</Key><Key color={blue} dash>权重</Key><Key color={gold}>平均高度</Key></>,
      caption:r`$\bar f=\dfrac{${k+1}}{${k+3}}$，$\xi\approx ${f(x,5)}$`,
      note:r`分子积分 $\int_0^1 x^{${k+2}}dx$，分母积分 $\int_0^1 x^{${k}}dx$。`+(k?'指数增大时，高处的相对权重更大。':'权重恒为 1，这就是普通积分平均值。')
    }
  }),
  'variable-limit':scene('移动两端，谁加面积、谁减面积',range('输入 x',0,1,.4,.05),x=>{
    const p=plane(0,3,0,4.3),l=x*x,h=1+2*x,v=(t:number)=>1+t
    const left=2*x*v(l),right=2*v(h)
    return {
      desc:'线性函数下的积分区间左右端都在移动。每端的面积变化率由端点高度与移动速度共同决定。',
      plot:<Chart p={p} x={[0,1,2,3]} y={[1,2,3,4]} names={['t','f']}>
        <Area p={p} a={l} b={h} top={v}/><Stroke pts={p.graph(v)}/>
        <Stroke pts={[p.at(l,0),p.at(l,v(l))]} color={gold} width={3}/>
        <Stroke pts={[p.at(h,0),p.at(h,v(h))]} color={blue} width={3}/>
        <Point xy={p.at(l,v(l))} color={gold}/><Point xy={p.at(h,v(h))} color={blue}/>
      </Chart>,
      legend:<><Key color={gold}>左端 x²</Key><Key color={blue}>右端 1 + 2x</Key></>,
      caption:r`$F'=${f(right)}-${f(left,5)}=${f(right-left,5)}$`,
      note:r`被积函数 $f(t)=1+t$。右端高度乘速度 2，左端高度乘速度 $2x=${f(2*x)}$。左端也向右移动，才要减去它扫过的部分。`
    }
  }),
  symmetry:scene('折回去以后，两处的高度正好互补',[range('取点 x',0,1,.2,.02),range('指数 k',1,10,4)],(x,k)=>{
    const p=plane(0,1,0,1),v=(u:number)=>u**k/(u**k+(1-u)**k)
    return {
      desc:'关于区间中点配对，两处高度相加为一。倒过来的曲线正好补全单位高度。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <Area p={p} a={0} b={1} top={v}/>
        <Stroke pts={p.graph(v)}/><Stroke pts={p.graph(t=>v(1-t))} color={blue} dash/>
        <Stroke pts={[p.at(x,0),p.at(x,v(x))]} width={4}/>
        <Stroke pts={[p.at(1-x,0),p.at(1-x,v(1-x))]} color={blue} width={4}/>
        <Point xy={p.at(x,v(x))}/><Point xy={p.at(1-x,v(1-x))} color={blue}/>
      </Chart>,
      point:p.readX,
      caption:r`$${f(v(x),5)}+${f(v(1-x),5)}=1$`,
      note:r`用 $g(t)=t^{${k}}$ 构造分式。虽然端点有一项为零，分母始终为正。原曲线和反射曲线的积分相等，高度和恒为一，所以各占一半。`
    }
  }),
  'def-change':scene('把起点和终点也送进换元式',[range('旧上限 b',.25,3,2,.25),modes('换元方向',['1 + x²','4 − x²'])],(b,i)=>{
    const a=i?4:1,h=i?-1:1,c=a+h*b*b
    return {
      board:<Steps lines={[
        ['原积分',r`$\int_0^{${f(b)}}2x(1+x^2)\,dx$`],
        ['新端点',r`$0\mapsto${a}$，$${f(b)}\mapsto ${f(c,4)}$`],
        ['微分',i?'$2x\\,dx=-du$':'$2x\\,dx=du$'],
        ['换完变量',i?r`$-\int_4^{${f(c,4)}}(5-u)\,du$`:r`$\int_1^{${f(c,4)}}u\,du$`]
      ]} active={1}/>,
      caption:r`两种换元都得到 $${f(b*b+b**4/2,9)}$`,
      note:i?'新变量从大走到小。可以保留负号和当前端点次序，也可以互换两限并去掉负号。':'检查最后一行，只能出现新变量 u 以及用它算出的新端点。'
    }
  }),
  'integral-parts':scene('下端的乘积项能不能省',range('给 x 加常数 c',-2,2,1,.5),c=>{
    const u=c===0?'x':'(x'+sign(c)+')'
    return {
      board:<Steps lines={[
        ['取函数','$f(x)=1+x^2$'],
        ['上端贡献',r`$(1+c)f(1)=${f(2*(1+c))}$`],
        ['下端贡献',r`$-cf(0)=${f(-c)}$`],
        ['余下积分',r`$-\int_0^1 f(x)\,dx=-\frac43$`]
      ]} active={2}/>,
      caption:r`$\int_0^1${u}f'(x)\,dx\approx ${f(c+2/3,6)}$`,
      note:c?'下端的 f 值为 1，另一个因子也不为零。若省去下端，算出的值将比正确值'+(c>0?'大 ':'小 ')+f(Math.abs(c))+'。':'这次恰好有 $c=0$，下端乘积才消失。积分下限是零本身并不足以省略下端。'
    }
  }),
  improper:scene('走向无穷远，还要加多少面积',[range('截断点 R',1,16,5),modes('衰减速度',['1/x','1/x²'])],(a,i)=>{
    const p=plane(1,16,0,1.1),v=(t:number)=>1/t**(i+1)
    return {
      desc:'从一开始积分到指定截断点。比较两条都趋于零的函数，前一条积累不止，后一条趋于有限总量。',
      point:p.readX,
      plot:<Chart p={p} names={['x','']} axes={false} x={[1,4,8,12,16]} y={[0,.5,1]}>
        <Area p={p} a={1} b={a} top={v}/><Stroke pts={p.graph(v)}/>
        <Stroke pts={[p.at(a,0),p.at(a,v(a))]} color={gold}/><Point xy={p.at(a,v(a))} color={gold}/>
      </Chart>,
      caption:r`截断积分约为 $${f(i?1-1/a:Math.log(a),6)}$`,
      note:i?r`$\int_1^R x^{-2}dx=1-1/R$。曲线下面还剩 $1/R\approx ${f(1/a,5)}$，所以极限是 1。`:r`$\int_1^R dx/x=\ln R$。把截断点从 4 移到 8，再到 16，两次都增加 $\ln2$，无穷多次相加会发散。`
    }
  }),
  singular:scene('把奇点附近的缺口缩小十倍',[range('取 ε = 10⁻ⁿ 中的 n',1,7,3),modes('指数 p',['1/2','1','3/2'])],(n,i)=>{
    const b=(1-i)/2,total=(k:number)=>b===0?k*Math.LN10:(1-10**(-k*b))/b
    return {
      board:<Table columns={['起点 ε','截断积分','这次增加']} rows={seq(7,1).map(k=>[r`$10^{-${k}}$`,f(total(k),5),f(total(k)-total(k-1),5)])} active={n-1}/>,
      caption:r`$\int_{10^{-${n}}}^1 x^{${[-.5,-1,-1.5][i]}}dx\approx ${f(total(n),6)}$`,
      note:['每次补回的量成等比衰减，截断积分趋于 2。','每次都补回同样多的面积，等于 $\\ln 10$，积分发散。','曲线在端点附近升得太快，新补回来的面积反而越来越大。'][i]+'端点奇点与无穷远处的判别方向不同。'
    }
  }),
  'comparison-integral':scene('一条曲线分两处比较',[modes('靠近哪一端',['零的右边','正无穷']),range('取样指数 k',0,5,2)],(i,k)=>{
    const ratio=(n:number)=>1/Math.sqrt(1+10**(-3*n))
    return {
      board:<Table columns={['x','比较对象','两者之比']} rows={seq(6).map(n=>[r`$10^{${i?n:-n}}$`,i?'$x^{-2}$':'$x^{-1/2}$',f(ratio(n),8)])} active={k}/>,
      caption:r`比值约 $${f(ratio(k),9)}$，极限为 1`,
      note:i?r`当 $x$ 很大，从 $\sqrt{x+x^4}$ 中提出 $x^2$，剩下 $\sqrt{1+x^{-3}}$。与 $x^{-2}$ 比较，无穷远端收敛。`:r`当 $x$ 接近零，从 $\sqrt{x+x^4}$ 中提出 $\sqrt x$，剩下 $\sqrt{1+x^3}$。与 $x^{-1/2}$ 比较，零端收敛。`
    }
  }),
} satisfies Collection
