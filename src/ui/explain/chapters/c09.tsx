import {scene,range,modes,plane,Chart,seq,green,gold,muted,Key,r,f,pi,blue,Point,Stroke,Area,region,angle,Guideline,type Collection} from '../model'

export const examples={
  'double-improper':scene('半径每翻一倍，会多积多少',[range('外半径 R',0,8,4,1,v=>String(2**v)),modes('衰减指数 p',['p = 1.5','p = 2','p = 2.5'],1)],(m,i)=>{
    const b=(1-i)*.5,p=2-b
    const total=(k:number)=>2*pi*(b===0?k*Math.LN2:(2**(k*b)-1)/b)
    const extra=(k:number)=>total(k+1)-total(k)
    const top=1.16*extra(i===0?7:0)
    const a=plane(0,8,0,top)
    return {
      desc:'各柱分别表示相邻两个二次幂半径之间圆环的积分。相同颜色的范围累加到当前外半径。',
      plot:<Chart p={a} x={seq(9)} names={['k','每圈积分']}>
        {seq(8).map(k=><rect key={k} x={a.X(k)+3} y={a.Y(extra(k))} width={a.X(1)-a.X(0)-6} height={a.Y(0)-a.Y(extra(k))} rx={2} fill={k<m?green:k===m?gold:muted} opacity={k>m?.32:.87}/>)}
      </Chart>,
      legend:<><Key>已累加</Key><Key color={gold}>下一圈</Key></>,
      caption:r`$2\pi\int_1^{${2**m}} r^{${f(1-p)}}dr\approx ${f(total(m))}$`,
      note:r`第 $k$ 个区间取半径 $[2^{k-1},2^k]$。再翻一倍会多约 $${f(extra(m))}$。`+['增量越来越大，积分发散。','每圈都贡献同一个正数，积分按对数速度发散。',r`每圈变成上圈的 $1/\sqrt2$，增量之和收敛于 $4\pi$。`][i]
    }
  }),
  double:scene('薄板每格的质量是密度乘面积',[range('每边的等分数 n',1,12,4),modes('面密度',['常数 1','常数 3','x² + y'])],(n,i)=>{
    const density=(x:number,y:number)=>i===2?x*x+y:i===0?1:3
    const p=plane(0,2,0,1,true),cell=2/n**2
    const data=seq(n*n).map(k=>{
      const a=k%n,b=Math.floor(k/n),v=density((2*a+1)/n,(b+.5)/n)
      return {x:p.X(2*a/n),y:p.Y((b+1)/n),v}
    })
    const total=data.reduce((t,q)=>t+q.v*cell,0)
    return {
      desc:'长为二、宽为一的薄板等分成小格，颜色越深，格内中点的密度越大。',
      plot:<Chart p={p} x={[0,1,2]} y={[0,1]}>
        {data.map((q,k)=><rect key={k} x={q.x} y={q.y} width={(p.right-p.left)/n} height={(p.bottom-p.top)/n} fill={green} fillOpacity={.12+.17*q.v} stroke="var(--plot-bg)" strokeWidth={1}/>)}
      </Chart>,
      caption:r`总质量的中点估计约为 $${f(total,6)}$`,
      note:r`共 $${n*n}$ 格，每格面积 $2/${n*n}$。`+(i===2?'各格密度用中点代表。把网格加密，估计值会靠近精确积分 $11/3$。':'常数密度下，无论如何分割，只要计入每格的面积，质量就保持不变。')
    }
  }),
  'double-mean':scene('圆盘缩小，总量和平均值谁趋于零',range('圆盘半径 r',.05,1,.55,.05),a=>{
    const p=plane(-1.1,1.1,-1.1,1.1,true),avg=30+5*a*a
    return {
      desc:'在中心温度为三十度的径向温度场里改变取样圆盘的半径，橙圈为取样边界。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        {seq(30).reverse().map(k=><circle key={k} cx={p.X(0)} cy={p.Y(0)} r={(p.X(1)-p.X(0))*(k+1)/30} fill={blue} fillOpacity=".08"/>)}
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(a)-p.X(0)} fill="none" stroke={gold} strokeWidth={2.6}/>
        <Point xy={p.at(0,0)} color={gold}/>
      </Chart>,
      caption:r`积分约 $${f(avg*pi*a*a,5)}$，均温 $${f(avg,5)}$ 度`,
      note:r`取 $T=30+10(x^2+y^2)$。盘内的平均值为 $30+5r^2$，总积分还要乘 $\pi r^2$。把半径缩到很小再比较。`
    }
  }),
  cartesian:scene('同一块区域，横着切还是竖着切',[range('切片位置',0,1,.5,.025),modes('积分次序',['先积 y','先积 x'])],(a,i)=>{
    const p=plane(0,1,0,1,true)
    const l=i?a:a*a,h=i?Math.sqrt(a):a
    const ends=[l,h].map(t=>i?p.at(t,a):p.at(a,t))
    return {
      desc:'直线与抛物线之间的区域，横切时右侧边界是平方根，竖切时下界是平方。',
      point:(x,y)=>i?p.readY(y):p.readX(x),
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <Area p={p} a={0} b={1} top={t=>t} bottom={t=>t*t}/>
        <Stroke pts={p.graph(t=>t*t)}/><Stroke pts={p.graph(t=>t)} color={blue}/>
        <Stroke pts={ends} color={gold} width={3}/>
        {ends.map((e,j)=><Point key={j} xy={e} color={gold} r={3.4}/>)}
      </Chart>,
      caption:i?r`$y\le x\le\sqrt y$`:r`$x^2\le y\le x$`,
      note:r`固定 $${i?'y':'x'}=${f(a)}$，橙线两端的读数约为 $${f(l,5)}$ 与 $${f(h,5)}$。`+(i?'横向看，先碰直线，再碰右侧抛物线。':'竖向看，抛物线在下，直线在上。')
    }
  }),
  order:scene('换序时，边界在哪个位置换了手',[range('从左到右或从下到上',0,1,.3,.025,x=>Math.round(x*1000)/10+'%'),modes('切片方向',['竖切','横切'])],(a,i)=>{
    const p=plane(-1,1,0,1,true),x=2*a-1
    const ends=i?[p.at(-a,a),p.at(a,a)]:[p.at(x,Math.abs(x)),p.at(x,1)]
    return {
      desc:'顶边水平的三角形。竖切时下端在原点换边，横切时左右端各在同一条边上。',
      plot:<Chart p={p} x={[-1,0,1]} y={[.5,1]}>
        <path d={region([p.at(-1,1),p.at(0,0),p.at(1,1)])} fill={green} fillOpacity=".14" stroke={muted}/>
        <Stroke pts={[p.at(-1,1),p.at(0,0)]} color={blue}/><Stroke pts={[p.at(0,0),p.at(1,1)]}/>
        <Stroke pts={ends} color={gold} width={3}/>
        <Point xy={ends[0]} color={gold}/><Point xy={ends[1]} color={gold}/>
      </Chart>,
      point:(t,u)=>i?p.readY(u):(p.readX(t)+1)/2,
      caption:i?r`$${f(-a)}\le x\le ${f(a)}$`:r`$${f(Math.abs(x))}\le y\le 1$`,
      note:i?'横向两端始终由 $x=-y$ 与 $x=y$ 给出，外层 y 从 0 到 1。':'下端是 $|x|$。'+(x<0?'当前在左半边，写成 $-x$。':x>0?'当前在右半边，写成 $x$。':'这里下端恰好从左边换到右边。')
    }
  }),
  'double-sym':scene('镜像取点，是加倍还是抵消',[range('圆周方向',0,360,35,1,v=>v+'°'),modes('配对方式',['x 关于 y 轴','x² 关于 y 轴','交换 x、y'])],(a,i)=>{
    const p=plane(-1.15,1.15,-1.15,1.15,true),x=.86*Math.cos(angle(a)),y=.86*Math.sin(angle(a)),b=i===2?y:-x,c=i===2?x:y
    const val=(t:number)=>i?t*t:t
    return {
      desc:'单位圆盘内对称的两点，比较两点的函数值之和。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(1)-p.X(0)} fill={green} fillOpacity=".1" stroke={green}/>
        <Guideline pts={[p.at(i===2?-1:0,-1),p.at(i===2?1:0,1)]} color={gold}/>
        <Stroke pts={[p.at(x,y),p.at(b,c)]} color={muted}/>
        <Point xy={p.at(x,y)} color={blue}/><Point xy={p.at(b,c)} color={gold}/>
      </Chart>,
      caption:r`$${f(val(x),4)}+${val(b)<-1e-7?'('+f(val(b),4)+')':f(val(b),4)}\approx ${f(val(x)+val(b),4)}$`,
      note:['函数取 x，两点数值互为相反数，整块区域积分为零。','函数取 $x^2$，两点数值相同，所以可取半圆再加倍。','交换两坐标，两份平方和变成到原点距离的平方。整盘上 $x^2$ 的积分等于径向平方积分的一半。'][i]
    }
  }),

} satisfies Collection
