import {scene,range,modes,plane,Stroke,Chart,Point,green,blue,gold,r,f,Key,par,Label,Arrow,d,angle,pi,Table,seq,Steps,Guideline,type XY,region,type Collection} from '../model'
import {world,surface,cyl,ring,axis,stroke,pin,glass,mesh,type Vec,path3} from '../space'

export const examples={
  'multi-chain':scene('对 x 求导时，两条路分别贡献多少',[range('x 的值',-2,2,1,.25),range('y 的值',-2,2,1.5,.25)],(x,y)=>{
    const u=x+y,v=x-y
    return {
      desc:'从 x 经 u 和 v 分别到达 z 等于 uv。两条路径先相乘，再把两路的结果相加。',
      plot:<>
        <Arrow a={[46,94]} b={[124,48]}/><Arrow a={[46,105]} b={[124,151]} color={blue}/>
        <Arrow a={[204,48]} b={[280,94]}/><Arrow a={[204,151]} b={[280,105]} color={blue}/>
        <Label at={[29,104]}>x</Label><Label at={[293,104]}>z</Label>
        <Label at={[164,45]} color={green}>u = {d(u)}</Label>
        <Label at={[164,165]} color={blue}>v = {d(v)}</Label>
        <Label at={[84,61]}>× 1</Label><Label at={[84,145]}>× 1</Label>
        <Label at={[245,60]} color={green}>× {par(v)}</Label><Label at={[245,149]} color={blue}>× {par(u)}</Label>
        <Label at={[168,104]}>相加得到 {d(u+v)}</Label>
      </>,
      caption:r`$z_x=${f(v)}+${par(u)}=${f(u+v)}$`,
      note:r`$u=x+y$，$v=x-y$，$z=uv$。固定 $x$，增大 $y$，上路贡献 $v$ 变小，下路贡献 $u$ 变大。两者之和总是 $2x$。`
    }
  }),
  'implicit-multi':scene('固定一个坐标，把球面切成圆',[range('截面上的参数角',0,360,45,1,a=>a+'°'),modes('固定哪个坐标',['固定 x = 1','固定 y = 2'])],(a,i)=>{
    const p=plane(-3.15,3.15,-3.15,3.15,true),radius=i?Math.sqrt(5):Math.sqrt(8),k=i?'x':'y'
    const w=radius*Math.cos(angle(a)),z=radius*Math.sin(angle(a))
    return {
      desc:'球面上一条竖直截线是圆。切线到达圆的左右端点时，无法继续把高度当成水平坐标的单值函数。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]} names={[k,'z']}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(radius)-p.X(0)} stroke={green} strokeWidth={2} fill={green} fillOpacity=".08"/>
        <Stroke pts={[p.at(0,0),p.at(w,z)]} color={blue}/>
        <Stroke pts={[p.at(w-z,z+w),p.at(w+z,z-w)]} color={gold}/>
        <Point xy={p.at(w,z)} color={gold}/>
      </Chart>,
      caption:a%180===0?'切线竖直，无法直接除以 z':r`$z_${k}=-${k}/z\approx ${f(-w/z)}$`,
      note:r`此截面满足 $${k}^2+z^2=${i?5:8}$。当前 $(${k},z)$ 约为 $(${f(w,2)},${f(z,2)})$。`+(a%180===0?'可反过来把水平坐标写成高度的函数。':'半径垂直于切线，切向量可取 $(z,-'+k+')$。')
    }
  }),
  'implicit-system':scene('一条直线何时与双曲线相切',range('两根之差 v − u',0,4,1,.05),z=>{
    const x=Math.sqrt(8+z*z),u=(x-z)/2,v=(x+z)/2
    const p=plane(0,4.6,0,4.6,true)
    return {
      desc:'直线 u 加 v 等于 x 与双曲线 uv 等于 2 的两个交点，在临界位置并为一个。',
      plot:<Chart p={p} x={[0,1,2,3,4]} y={[1,2,3,4]} names={['u','v']}>
        <Stroke pts={p.graph(t=>2/t,.42,4.6)}/>
        <Stroke pts={p.graph(t=>x-t)} color={blue}/>
        <Point xy={p.at(v,u)} open color={blue}/><Point xy={p.at(u,v)} color={gold} r={5}/>
      </Chart>,
      legend:<><Key>uv = 2</Key><Key color={blue}>u + v = x</Key></>,
      caption:z===0?'两根重合，系数行列式为零':r`$u'\approx${f(-u/z)}$，$v'\approx${f(v/z)}$`,
      note:r`$x\approx${f(x)}$。看橙点这一支，$u\approx${f(u)}$，$v\approx${f(v)}$。`+(z===0?'此时两式求导会要求斜率和同时为 1 和 0，有限导数不存在。':'逐渐减小两点的间距，观察两种变化率如何互相抵消，仍保持和为 1。')
    }
  }),
  'multi-domain':scene('切开上半球，看等高线如何收缩',range('截面高度 c',-.5,2.5,1.25,.05),c=>{
    const s=world(),R=Math.sqrt(Math.max(0,4-c*c))
    surface(s,'jade',(u,v)=>cyl(2*Math.cos(pi*u/2),2*pi*v,2*Math.sin(pi*u/2)),glass)
    ring(s,0,2)
    axis(s,[0,0,-.5],[0,0,2.64],'z')
    surface(s,'sky',(u,v)=>[4.4*u-2.2,4.4*v-2.2,c],{glass:true,alpha:.23})
    if(c>=0&&c<2)ring(s,c,R,'sand')
    if(c===2)pin(s,[0,0,2],'sand')
    if(c>=0&&c<2)stroke(s,[[0,0,c],[R,0,c]],'sand',2.3,{through:true})
    return {
      space:s,
      desc:'水平面与上半球相交所得圆，从赤道向球顶升高时半径不断变小。',
      caption:c<0||c>2?'此高度没有交点':c===2?'交集只有球顶一个点':r`等高圆的半径约为 $${f(R,4)}$`,
      note:c<0?'平方会丢掉高度的符号。虽然圆方程可能有解，根式表示的却只有上半球。':c>2?'最高点的高度也只有 2，截面已经越过球顶。':r`$x^2+y^2=4-c^2=${f(4-c*c,4)}$。取 $c=0$，恰好能看清定义域的边界。`
    }
  }),
  'multi-limit':scene('直线都试过了，还能从哪里走',[range('路径上取 x = 10⁻ⁿ',0,6,2),modes('到达原点的路径',['y = x','y = x²','y = −x²','y = x³'])],(n,i)=>{
    const v=(j:number)=>{
      const x=10**-j,k=[1/x,1,-1,x][i]
      return k/(1+k*k)
    }
    return {
      board:<Table columns={['x','$y/x^2$','函数值']} active={n} rows={seq(7).map(j=>[r`$10^{-${j}}$`,[10**j,1,-1,f(10**-j,6)][i],f(v(j),7)])}/>,
      caption:r`沿这一路径的极限为 $${[0,'1/2','-1/2',0][i]}$`,
      note:r`把 $x^2y/(x^4+y^2)$ 同除以 $x^4$，令 $k=y/x^2$，得到 $k/(1+k^2)$。`+(i===1||i===2?'这条路径使 k 保持常数，与直线的结果就不同。':'再改成抛物线，试试让分母里的两项同阶。')
    }
  }),
  partial:scene('从曲面切出一条能求导的曲线',[range('固定坐标 b',-1,1,.5,.05),modes('求哪个偏导',['固定 y','固定 x'])],(b,i)=>{
    const s=world(),at=(x:number,y:number):Vec=>[x,y,.5*x*x+x*y-.5*y*y]
    surface(s,'jade',(u,v)=>at(u*2.4-1.2,v*2.4-1.2),{...mesh,glass:true})
    const cut=(t:number)=>i?at(b,t):at(t,b),c=cut(.5),m=i?b-.5:b+.5
    stroke(s,path3(t=>cut(2.4*t-1.2)),'sky',3,{through:true})
    stroke(s,[-.92,.63].map((t):Vec=>[c[0]+(i?0:t),c[1]+(i?t:0),c[2]+m*t]),'sand',2.7,{through:true})
    pin(s,c,'sand','切点')
    return {
      space:s,
      desc:'二次曲面上的蓝色截线固定一个坐标，橙色为另一个坐标在零点五处的切线。',
      caption:i?r`$z_y=x-y=${f(m)}$`:r`$z_x=x+y=${f(m)}$`,
      note:r`$z=x^2/2+xy-y^2/2$。取 $(x,y)=(${f(c[0])},${f(c[1])})$。在这条蓝线上，${i?'横坐标 x':'纵坐标 y'}固定，照一元函数求斜率即可。`
    }
  }),
  total:scene('平面预测的误差能否比距离更快趋零',[range('距原点 ρ',.05,1,.6,.05),modes('附加项',['xy','√(x²+y²)'])],(a,i)=>{
    const p=plane(0,360,-.65,1.12),v=(t:number)=>i?1:a*Math.sin(2*angle(t))/2
    return {
      desc:'沿半径固定的圆周扫过所有方向，比较实际增量减去平面预测再除以半径所得的误差。',
      plot:<Chart p={p} x={[0,90,180,270,360]} y={[-.5,0,.5,1]} names={['°','误差 / ρ']}>
        <Guideline pts={[p.at(0,a/2),p.at(360,a/2)]} color={blue}/>
        <Guideline pts={[p.at(0,-a/2),p.at(360,-a/2)]} color={blue}/>
        <Stroke pts={p.graph(v)} color={i?gold:green}/>
      </Chart>,
      caption:r`相对误差的最大绝对值为 $${f(i?1:a/2)}$`,
      note:i?r`把 $x+y$ 加上距离本身。用平面 $z=x+y$ 估计时，除以距离后误差恒为 1。沿轴的左右差商也不同。`:r`比较 $x+y+xy$ 和 $x+y$。所有方向都夹在两条虚线间，缩小半径，误差除以距离后仍一起趋零。`
    }
  }),
  mixed:scene('刚才固定的因子，这次也要求导',[modes('外层函数',['s','s²','eˢ']),range('代入 s = xy',-1,1,.5,.05)],(i,t)=>{
    const a=[1,2*t,Math.exp(t)][i],b=[0,2,Math.exp(t)][i]
    return {
      board:<Steps lines={[
        ['先对 x',r`$z_x=yf'(xy)$`],
        ['对系数 y',r`$1\cdot f'(xy)\approx ${f(a,5)}$`],
        ['对复合项',r`$y\cdot xf''(xy)\approx ${f(t*b,5)}$`],
        ['两项相加',r`$z_{xy}\approx ${f(a+t*b,5)}$`]
      ]} active={1}/>,
      caption:r`漏掉第一项会少算 $f'(s)\approx ${f(a)}$`,
      note:['取最简单的 $z=xy$，若漏了对 y 求导，就会把 1 错算为 0。','展开成 $x^2y^2$ 再逐次求偏导，会得到 $4xy$，正好可核对。','两条求导路径给出 $e^s$ 和 $se^s$，所以结果是 $(1+s)e^s$。'][i]
    }
  }),
  'lagrange-mult':scene('沿直线寻找离原点最近的点',range('约束上的横坐标 x',-.2,1.2,.8,.025),x=>{
    const y=1-x,p=plane(-1.4,1.9,-1.4,1.9,true),a=p.at(x,y),v=x*x+y*y
    return {
      desc:'在约束直线上移动点，过该点的等值圆在最小时与直线相切，目标梯度与约束法向量平行。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(Math.sqrt(v))-p.X(0)} stroke={green} strokeWidth={2} fill={green} fillOpacity=".08"/>
        <Stroke pts={p.graph(t=>1-t)} color={blue}/>
        <Arrow a={a} b={p.at(1.55*x,1.55*y)} color={gold}/>
        <Guideline pts={[p.at(x-.6,y-.6),p.at(x+.6,y+.6)]} color={blue}/>
        <Point xy={a}/>
      </Chart>,
      legend:<><Key color={blue}>约束</Key><Key>等值线</Key><Key color={gold}>梯度方向</Key></>,
      caption:r`$f=x^2+y^2\approx ${f(v,5)}$`,
      note:x===.5?'此时圆与直线相切，梯度 $(2x,2y)$ 平行于 $(1,1)$。再用配方可证是全局最小值。':'试让箭头沿着虚线。约束为 $x+y=1$，移动时半径的平方就是目标值。'
    }
  }),
  'closed-region':scene('一条边上的最小值就是全局最小吗',[modes('检查范围',['斜边','横边','竖边','内部线段']),range('在线段上的位置',0,1,.5,.05)],(i,t)=>{
    const p=plane(-.12,1.12,-.12,1.12,true),a=p.at
    const locate=(v:number):XY=>[[v,1-v],[v,0],[0,v],[v/2,v/2]][i] as XY
    const [x,y]=locate(t),h=x*x+y*y
    return {
      desc:'在第一象限的直角三角形中沿边或中线移动，比较离原点距离的平方。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <path d={region([a(0,0),a(1,0),a(0,1)])} stroke={green} strokeWidth={2} fill={green} fillOpacity=".12"/>
        <Stroke pts={[a(...locate(0)),a(...locate(1))]} color={blue} width={3}/>
        <Stroke pts={[a(0,0),a(x,y)]} color={gold} dash/>
        <Point xy={a(x,y)} color={gold} r={5}/>
      </Chart>,
      caption:r`$(${f(x)},${f(y)})$ 处 $f\approx${f(h,5)}$`,
      note:i===0?'在斜边中点取到该边最小值 0.5。换到另外两条边，再看它是不是整块区域的最低点。':'目标为 $x^2+y^2$。原点取 0，另外两个顶点各取 1。结合斜边与内部的候选点才能完成比较。'
    }
  }),
  gradient:scene('把梯度投影到行走方向',range('与梯度的夹角',0,180,60,1,v=>v+'°'),a=>{
    const p=plane(-5.6,5.6,-5.6,5.6,true),o=p.at(0,0),t=Math.atan2(4,3)+angle(a),m=5*Math.cos(angle(a))
    const pt=(s:number)=>p.at(s*Math.cos(t),s*Math.sin(t))
    return {
      desc:'梯度向量为三、四。转动单位方向，橙色投影的带符号长度即方向导数。',
      plot:<Chart p={p} x={[-5,0,5]} y={[-5,5]}>
        <Guideline pts={[pt(-5.5),pt(5.5)]}/><Guideline pts={[p.at(3,4),pt(m)]}/>
        <Arrow a={o} b={p.at(3,4)} width={3.1}/>
        <Arrow a={o} b={pt(m)} color={gold}/>
        <Arrow a={o} b={pt(1)} color={blue} width={3.5}/>
      </Chart>,
      legend:<><Key>梯度</Key><Key color={blue}>单位方向</Key><Key color={gold}>投影</Key></>,
      caption:r`$D_{\mathbf u}f=5\cos ${a}^\circ\approx ${f(m,4)}$`,
      note:'梯度为 $(3,4)$，长度为 5。'+(a===90?'此时沿等值线的切向走，一阶变化率为零。':m>0?'投影同向，沿此方向上升。夹角为零时上升最快。':'投影与行走方向相反，所以高度下降。')
    }
  }),
  'taylor-two':scene('混合项前的 2 和阶乘怎样相消',[range('横向增量 h',-.5,.5,.3,.05),range('纵向增量 k',-.5,.5,-.2,.05)],(h,k)=>{
    const a=h+k,b=h*h/2+h*k+k*k/2
    return {
      board:<Steps lines={[
        ['原函数',r`$f(x,y)=e^{x+y}$，在原点展开`],
        ['一次项',r`$h+k=${f(a)}$`],
        ['两条交叉路径',r`$hk+kh=${f(2*h*k,4)}$`],
        ['二次项',r`$(h^2+2hk+k^2)/2=${f(b,6)}$`]
      ]} active={2}/>,
      caption:r`二阶近似 $${f(1+a+b,6)}$，真值约 $${f(Math.exp(a),6)}$`,
      note:'原点处各二阶偏导都是 1，混合项在除以 2 后为 $hk$。'+(a===0?'此时沿等值线前进，两个纯二次项也被它抵消。':'试让两个增量互为相反数。')
    }
  }),
} satisfies Collection
