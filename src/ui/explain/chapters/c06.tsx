import {scene,range,modes,Label,Stroke,Guideline,Point,green,blue,muted,gold,region,trace,f,r,pct,plane,Chart,Area,site,angle,pi,Arrow,seq,type Collection} from '../model'
import {world,disk,axis,stroke,surface,ring,pin,glass,cyl,type Vec,blend} from '../space'

export const examples={
  pressure:scene('同样高的水层，哪一层推得更用力',[range('选取的深度 h/H',0,1,.5,.05),modes('板的形状',['矩形','下窄的三角形'])],(h,tri)=>{
    const w=(t:number)=>tri?1-t:1,load=(t:number)=>t*w(t)
    const area=h*h/2-(tri?h**3/3:0),all=tri?1/6:.5
    const x=(t:number)=>194+116*load(t),y=(t:number)=>29+145*t
    return {
      desc:'左图在水下竖直的板上取窄带，右图按相同深度画出压强乘带宽的结果，阴影表示选中深度以上的总力。',
      point:(_,v)=>(v-29)/145,
      plot:<>
        <path d="M17 29H317" stroke={blue} strokeWidth={2}/>
        <Label at={[81,17]}>板宽</Label><Label at={[244,17]}>压强 × 宽度</Label>
        <path fill={blue} fillOpacity=".14" stroke={blue} d={region([[21,29],[141,29],[81+60*w(1),174],[81-60*w(1),174]])}/>
        <path d="M194 29V174H310" fill="none" stroke={muted}/>
        <path d={region([[194,y(h)],...trace(64,t=>[x(t*h),y(t*h)])])} fill={green} opacity=".28"/>
        <Stroke pts={trace(64,t=>[x(t),y(t)])}/>
        <Guideline pts={[[16,y(h)],[312,y(h)]]}/>
        <Stroke pts={[[81-60*w(h),y(h)],[81+60*w(h),y(h)]]} color={gold} width={5}/>
        <Stroke pts={[[194,y(h)],[x(h),y(h)]]} color={gold} width={3}/>
        <Point xy={[x(h),y(h)]} color={gold}/>
        <Label at={[81,194]} color={blue}>相对宽度 {f(w(h))}</Label>
        <Label at={[252,194]} color={green}>相对力密度 {f(load(h),4)}</Label>
      </>,
      caption:'这条线以上的水压力占 '+pct(area/all),
      note:tri?r`记 $t=h/H$。宽度随深度按 $1-t$ 减小，单位深度受力正比于 $t(1-t)$，最大处在半深，底端缩成一个点。`:r`宽度不变。右边小三角形与大三角形相似，面积之比为 $(h/H)^2$。水深翻倍，单位深度受力翻倍，累计力变成四倍。`
    }
  }),
  area:scene('上下交换后，该积差还是积绝对值',range('右端点 b',-1,1,.6,.05),b=>{
    const p=plane(-1,1,-1.12,1.12,true),v=(x:number)=>x**3,w=(x:number)=>x
    const F=b*b/2-b**4/4,algebra=F-.25,area=.25+Math.sign(b)*F
    return {
      desc:'比较直线与三次曲线之间的两块面积，原点两边上下顺序正好相反。',
      point:p.readX,
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <Area p={p} a={-1} b={Math.min(b,0)} top={v} bottom={w} color={blue} opacity={.46}/>
        {b>0&&<Area p={p} a={0} b={b} top={w} bottom={v} opacity={.42}/>}
        <Stroke pts={p.graph(v)}/><Stroke pts={p.graph(w)} color={blue}/>
        <Stroke pts={[p.at(b,w(b)),p.at(b,v(b))]} color={gold} width={3}/>
      </Chart>,
      caption:r`有向积分约 $${f(algebra,5)}$，面积约 $${f(area,5)}$`,
      note:r`从 $-1$ 积到 $b$。在原点左边 $x-x^3$ 取负值，求面积须换成 $x^3-x$。当 $b=1$，两个有向积分相消，面积却相加。`
    }
  }),
  'polar-area':scene('同样的厚度，向外移动有多大变化',[range('内半径 r',0,2,1,.05),range('角宽',10,130,70,5,a=>a+'°')],(a,b)=>{
    const o=site(141,171),t=angle(b),h=.5,k=60
    const arc=(rad:number)=>trace(90,u=>o(k*rad,u*t))
    return {
      desc:'外圆扇形中去掉内圆扇形，比较半径差的平方与平方差。',
      plot:<>
        <path d={region([o(0,0),...arc(a)])} fill={blue} fillOpacity=".13" stroke={blue} strokeDasharray="4 3"/>
        <path d={region([...arc(a+h),...arc(a).reverse()])} fill={green} fillOpacity=".29" stroke={green} strokeWidth={1.8}/>
        <Stroke pts={[o(k*a,0),o(k*(a+h),0)]} color={gold} width={4}/>
        <Label at={[141+k*(a+h/2),191]}>0.5</Label>
        <Label at={[69,184]}>角宽 {f(t)} rad</Label>
      </>,
      caption:r`$S=\tfrac12(R^2-r^2)\theta\approx ${f(((a+h)**2-a*a)*t/2,5)}$`,
      note:r`若误写成 $\tfrac12(R-r)^2\theta$，会得到约 $${f(h*h*t/2)}$，漏去 $r(R-r)\theta$。`+(a===0?'内半径为零时两种写法恰巧相同。':'把内半径增大，观察遗漏的部分如何变化。')
    }
  }),
  volume:scene('穿过转轴后，圆环会变成什么',range('线段下端 a',-2.5,1,-.5,.1),a=>{
    const s=world(),R=Math.max(Math.abs(a),1.5),hole=Math.max(a,0)
    disk(s,0,R,'jade',hole)
    axis(s,[0,0,-.85],[0,0,1.24],'轴')
    stroke(s,[[a,0,0],[1.5,0,0]],'sand',4,{through:true})
    pin(s,[a,0,0],'sand','a');pin(s,[1.5,0,0],'sand','1.5')
    return {
      space:s,angle:[-23,51],
      desc:'橙色线段横跨坐标 a 到一点五，旋转一周后的截面用绿色标出。',
      caption:r`截面积 $S=${f(R*R-hole*hole,4)}\pi$`,
      note:r`线段从 $${f(a)}$ 到 1.5，绕零处的竖轴旋转。`+(a>0?r`两端在同一侧，内半径为 $${f(hole)}$，外半径为 1.5。`:r`最近距离已经为零，最远距离为 $${f(R)}$。两边扫过的圆盘有包含关系，只保留较大的那个。`)
    }
  }),
  shell:scene('把一条竖带卷成薄筒',range('半径 x',0,1,.55,.025),x=>{
    const s=world(),h=1-x*x
    surface(s,'jade',(u,v)=>cyl(u,2*pi*v,1-u*u),glass)
    ring(s,0,1,'jade')
    if(x>0&&h>0)surface(s,'sand',(u,v)=>cyl(x,2*pi*v,u*h),{v:64,vLines:8,glass:false,rim:false})
    ring(s,0,x,'sand');ring(s,h,x,'sand')
    axis(s,[0,0,0],[0,0,1.27],'y')
    stroke(s,[[0,0,0],[x,0,0],[x,0,h]],'ink',2,{through:true})
    pin(s,[x,0,h],'sand')
    return {
      space:s,
      desc:'曲线 y 等于一减 x 平方下的区域绕 y 轴旋转。橙色为指定半径处的圆柱壳。',
      caption:r`$2\pi x(1-x^2)\approx ${f(2*pi*x*h,5)}$`,
      note:r`薄筒高 $1-x^2\approx${f(h,4)}$，周长约 $${f(2*pi*x,4)}$。相乘再乘厚度 $dx$ 得体积微元。半径走到 0 或 1 时，周长或高度有一项归零。`
    }
  }),
  arc:scene('用折线逼近四分之一圆弧',range('短弦条数 n',1,28,3),n=>{
    const p=plane(0,1.1,0,1.1,true),c=(t:number)=>p.at(Math.cos(t*pi/2),Math.sin(t*pi/2)),pts=trace(n,c)
    const len=2*n*Math.sin(pi/(4*n))
    return {
      desc:'单位圆在第一象限的弧等角分割，依次连接分点得到内接折线。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <Stroke pts={trace(96,c)} color={blue} width={3}/>
        <Stroke pts={pts} color={gold}/>
        {pts.map((a,i)=><Point key={i} xy={a} color={gold} r={n>12?2:3.6}/>)}
      </Chart>,
      caption:r`折线长 $2n\sin\dfrac\pi{4n}\approx ${f(len,6)}$`,
      note:r`每条短弦对应圆心角 $\pi/(2n)$。总长比真实弧长 $\pi/2$ 少约 $${f(pi/2-len,6)}$，增加分段数可使差距缩小。`
    }
  }),
  'surface-area':scene('圆台的侧面积该乘哪条长度',range('右端半径 R',.2,2,1.8,.1),a=>{
    const s=world(),l=Math.hypot(2,a-1)
    surface(s,'jade',(u,v)=>cyl(1+u*(a-1),2*pi*v,2*u),glass)
    ring(s,0,1);ring(s,2,a)
    axis(s,[0,0,-.3],[0,0,2.4],'x')
    stroke(s,[[1,0,0],[a,0,2]],'sand',3.6,{through:true})
    stroke(s,[[1,0,0],[1,0,2],[a,0,2]],'ink',1.4,{dash:true,through:true})
    return {
      space:s,angle:[-57,18],
      desc:'一条斜线旋转出圆台的侧面。橙色母线和它的竖直投影组成直角三角形。',
      caption:r`母线长 $l=\sqrt{4+(R-1)^2}\approx ${f(l,4)}$`,
      note:r`沿轴走了 2，两端半径是 1 和 $${f(a)}$。取两端圆周的平均值乘母线长，侧面积 $\pi(1+R)l\approx ${f(pi*(1+a)*l,4)}$。`+(a===1?'这时正好是圆柱。':'用轴向长度代替会低估。')
    }
  }),
  section:scene('锥体切到一半，截面还剩一半吗',[range('从顶点量到截面 h/H',0,1,.5,.05),modes('底面',['圆形','正方形'])],(a,i)=>{
    const s=world(),h=2-2*a
    if(i){
      const corners:Vec[]=[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]]
      corners.forEach((p,k)=>surface(s,'jade',(u,v)=>blend([0,0,2],blend(p,corners[(k+1)%4],u),v),{glass:true}))
      if(a>0)surface(s,'sand',(u,v)=>[a*(2*u-1),a*(2*v-1),h])
    }else{
      surface(s,'jade',(u,v)=>cyl(u,2*pi*v,2-2*u),glass)
      ring(s,0,1)
      disk(s,h,a)
    }
    pin(s,[0,0,2],'ink','顶点')
    stroke(s,[[0,0,2],[0,0,h]],'sand',2.6,{through:true})
    return {
      space:s,
      desc:'锥体中平行底面的截面。距离顶点越近，截面面积按距离的平方减小。',
      caption:'截面积占底面的 '+pct(a*a,2),
      note:r`相似比 $t=h/H=${f(a)}$。每个长度缩放 $t$ 倍，截面缩放 $t^2$ 倍。把截面积对高度积分，上部小锥体的体积占整锥体的 ${pct(a**3,3)}。`
    }
  }),
  work:scene('把每层水提到同一个出口',[range('距池底高度 y',0,3,1,.1),range('出口高出水面',0,2,.5,.25)],(y,a)=>{
    const H=3+a,Y=(v:number)=>170-v*28,density=1000*9.8*2
    return {
      desc:'三米深直筒池，选取一薄层水。橙色箭头标出从该层提到出口需要上升的距离。',
      plot:<>
        <rect x={41} y={86} width={146} height={84} fill={blue} fillOpacity=".22"/>
        <path d="M41 76V170H187V76" fill="none" stroke={muted} strokeWidth="2"/>
        <Stroke pts={[[41,86],[187,86]]} color={blue}/>
        <Stroke pts={[[41,Y(y)],[187,Y(y)]]} color={green} width={4}/>
        <Guideline pts={[[117,Y(y)],[228,Y(y)]]}/>
        <Arrow a={[212,Y(y)]} b={[212,Y(H)]} color={gold}/>
        <Stroke pts={[[212,Y(H)],[255,Y(H)]]} color={gold}/>
        <Label at={[260,Y(H)+4]} color={gold} anchor="start">出口</Label>
        <Label at={[116,192]}>截面积 2 m²</Label><Label at={[260,(Y(y)+Y(H))/2+18]}>升 {f(H-y)} m</Label>
      </>,
      caption:r`$dW\approx ${f(density*(H-y)/1000)}\,dy$ 千焦`,
      note:r`水深 3 米，取 $g=9.8$，每立方米水重 9.8 千牛。提升距离为 $${f(H)}-y$。对全部水层积分，忽略损耗共需约 $${f(density*3*(H-1.5)/1000)}$ 千焦。`
    }
  }),
  centroid:scene('把支点移到力矩抵消的位置',[range('支点坐标 a',0,6,3,.05),modes('右端质量',['1 kg','2 kg','3 kg','5 kg'],1)],(a,i)=>{
    const m=[1,2,3,5][i],center=6*m/(m+1),gap=m*(6-a)-a,X=(x:number)=>44+41*x
    return {
      desc:'轻杆两端放砝码。支点在平衡点左侧时右侧力矩较大，在平衡点右侧时左侧力矩较大。',
      plot:<>
        <Stroke pts={[[44,104],[290,104]]} color={muted} width={5}/>
        <circle cx={44} cy={89} r={14} fill={green}/><circle cx={290} cy={103-14*Math.sqrt(m)} r={14*Math.sqrt(m)} fill={blue}/>
        <Label at={[44,62]}>1 kg</Label><Label at={[290,27]}>{m} kg</Label>
        {seq(7).map(k=><g key={k}><text x={X(k)} y={156} textAnchor="middle">{k}</text></g>)}
        <path d={region([[X(a),104],[X(a)-14,134],[X(a)+14,134]])} fill={gold}/>
        <Guideline pts={[[X(center),49],[X(center),139]]} color={green}/>
        <Label at={[X(center),39]} color={green}>重心</Label>
        <Label at={[168,186]}>力矩去掉公共因子 g</Label>
      </>,
      point:t=>(t-44)/41,
      caption:r`左 $${f(a)}$　右 $${f(m*(6-a))}$　${Math.abs(gap)<1e-8?'平衡':gap>0?'右端下沉':'左端下沉'}`,
      note:r`轻杆长度 6 米。平衡时 $a=${m}(6-a)$，解得 $a=${f(center)}$。把右端砝码换重，支点也要向它靠近。`
    }
  }),
} satisfies Collection
