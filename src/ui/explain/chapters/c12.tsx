import {scene,range,modes,Label,Point,Stroke,seq,f,r,plane,angle,blue,green,gold,muted,Key,Chart,type XY,Arrow,Guideline,trace,pi,type Collection} from '../model'
import {world,axis,axes,stroke,surface,type Vec,blend,pin,cyl,ring,path3,vector,scale,glass,disk} from '../space'

export const examples={
  'line-one':scene('把时间等分，长度也会均分吗',[range('标出第几段',1,6,3),modes('走法',['匀速','先慢后快','反向走'],1)],(k,i)=>{
    const x=(j:number)=>i===0?j/6:i===1?(j/6)**2:1-(j/6)**2
    const l=x(k-1),h=x(k),len=Math.abs(h-l)
    const a=(j:number)=>[40+j*42,52] as XY,b=(j:number)=>[40+252*x(j),147] as XY
    return {
      desc:'六段等长的时间，通过不同的参数化对应到细丝上的六段。高亮部分是同一个时间段走过的长度。',
      plot:<>
        <Label at={[166,20]}>时间 t　每段 1/6</Label>
        <path d="M40 52H292M40 147H292" stroke={muted} strokeWidth={2}/>
        {seq(7).map(j=><g key={j}>
          <Stroke pts={[a(j),b(j)]} color={j===k||j===k-1?gold:muted} width={1.2}/>
          <Point xy={a(j)} color={blue} r={3.5}/><Point xy={b(j)} r={3.5}/>
        </g>)}
        <Stroke pts={[a(k-1),a(k)]} color={blue} width={6}/>
        <Stroke pts={[b(k-1),b(k)]} color={gold} width={6}/>
        <Label at={[40,170]}>0</Label><Label at={[292,170]}>1</Label>
        <Label at={[166,192]}>细丝位置 x　此段长 {f(len,4)}</Label>
      </>,
      caption:r`本段质量 $\dfrac{${f(l)}+${f(h)}}2\cdot ${f(len,4)}\approx ${f(len*(l+h)/2,4)}$`,
      note:r`$x=${['t','t^2','1-t^2'][i]}$，$ds=\lvert ${i===0?'1':'2t'}\rvert dt$（$t$ 从 0 到 1）。线密度为 $x$，每段的平均密度就是两端的均值。六段质量相加总是 $1/2$。`
    }
  }),
  inertia:scene('同一个质点，换轴后离轴多远',[range('圆环上的角度',0,360,30,1,v=>v+'°'),modes('转动轴',['x 轴','y 轴','z 轴'])],(a,i)=>{
    const p=plane(-1.2,1.2,-1.2,1.2,true),x=Math.cos(angle(a)),y=Math.sin(angle(a))
    const len=[Math.abs(y),Math.abs(x),1][i]
    return {
      desc:'单位圆上的质点，用金色线标出到选定轴的垂直距离。z 轴在图中垂直纸面。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(1)-p.X(0)} stroke={green} strokeWidth={2} fill="none"/>
        {i<2?<Stroke pts={i?[p.at(0,-1.2),p.at(0,1.2)]:[p.at(-1.2,0),p.at(1.2,0)]} color={blue} width={3}/>:<Point xy={p.at(0,0)} color={blue} r={5}/>}
        <Stroke pts={[p.at(i===0?x:0,i===1?y:0),p.at(x,y)]} color={gold} width={3}/>
        <Point xy={p.at(x,y)} color={gold} r={5}/>
      </Chart>,
      legend:<><Key color={blue}>转轴</Key><Key color={gold}>离轴距离</Key></>,
      caption:r`$r^2=${['y^2','x^2','x^2+y^2'][i]}\approx${f(len*len)}$`,
      note:'令圆环半径为 1。'+(i!==2?'沿圆环移动质点，在相同角度切换 x 和 y 轴，两个读数相加总为 1。':'每个质点到 z 轴的距离都相同。均匀圆环绕 x、y 两轴的惯量相等，且二者之和等于绕 z 轴的惯量。')
    }
  }),
  triple:scene('在三角形投影内竖起一根细柱',[range('底部横坐标 x',0,1,.2,.05),range('底部纵坐标 y',0,1,.3,.05)],(x,y)=>{
    const s=world(),h=+(1-x-y).toFixed(8)
    const o:Vec=[0,0,0],a:Vec=[1,0,0],b:Vec=[0,1,0],c:Vec=[0,0,1]
    for(const [p,q,t] of [[o,a,b],[c,a,b]])surface(s,p===o?'sky':'jade',(u,v)=>blend(p,blend(q,t,v),u),{glass:true})
    stroke(s,[o,c],'jade',1.3)
    stroke(s,[a,[1,1,0],b],'slate',1.1,{dash:true})
    axes(s,1.18)
    if(h>0)stroke(s,[[x,y,0],[x,y,h]],'sand',4,{through:true})
    pin(s,[x,y,0],h<0?'rose':'sand',h<0?'投影外':undefined)
    if(h>0)pin(s,[x,y,h],'sand')
    return {
      space:s,angle:[-46,22],
      desc:'第一卦限内由坐标面和斜平面围出的四面体，底面投影为三角形。',
      caption:h<0?'底点落在投影外，没有这根柱':h===0?'在斜边上，上下限重合':r`$0\le z\le 1-x-y=${f(h)}$`,
      note:r`由 $1-x-y\ge0$ 得到底面条件。横坐标定为 $${f(x)}$ 后，$y$ 最多取 $${f(1-x)}$。`+(h<0?'试把纵坐标减小。':'换一个点，再比较柱子的高度。')
    }
  }),
  cylindrical:scene('到轴的距离和到原点的距离',[range('点的高度 z',-12,12,12),modes('观察量',['柱面坐标','球面坐标'])],(z,i)=>{
    const s=world(),P:Vec=[3,4,z],A:Vec=[3,4,0],o:Vec=[0,0,0]
    const h=Math.hypot(5,z),phi=Math.acos(z/h),az=Math.atan2(4,3)
    axis(s,[0,0,Math.min(-1,z)],[0,0,Math.max(6,z+1)],'z')
    axis(s,o,[5.5,0,0],'x');axis(s,o,[0,5.5,0],'y')
    stroke(s,[o,A],i?'sky':'sand',i?2:3.3)
    stroke(s,[A,P],'slate',1.6,{dash:true})
    stroke(s,[o,P],i?'sand':'sky',i?3.3:2)
    if(i)stroke(s,path3(u=>cyl(2*Math.sin(u*phi),az,2*Math.cos(u*phi))),'sand',2.2)
    else ring(s,0,5,'jade',true)
    pin(s,P,'sand','P')
    return {
      space:s,
      desc:'空间点到 z 轴的距离始终为五，改变高度，球面坐标中的半径和极角同时变化。',
      caption:i?r`$\rho\approx ${f(h,4)}$，$\varphi\approx ${f(phi*180/pi,2)}^\circ$`:r`$r=5$，$z=${z}$`,
      note:r`取 $P=(3,4,${z})$。`+(i?r`极角从正 z 轴量起，$\cos\varphi=z/\rho$，负高度对应钝角。`:'投影到水平面的位置不动。点到 z 轴的距离恒为直角三角形底边 5。')
    }
  }),
  'line-two':scene('力沿圆周切向还是指向圆心',[range('所在角度',0,360,45,1,a=>a+'°'),modes('力场',['向心','逆时针切向','顺时针切向'])],(a,i)=>{
    const p=plane(-1.85,1.85,-1.85,1.85,true),x=Math.cos(angle(a)),y=Math.sin(angle(a)),q=p.at(x,y)
    const [u,v]=[[-x,-y],[-y,x],[y,-x]][i]
    return {
      desc:'沿单位圆逆时针走，比较单位切向与不同方向的单位力。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(1)-p.X(0)} stroke={green} fill="none" strokeWidth={2}/>
        <Arrow a={q} b={p.at(x+u,y+v)} color={gold} width={3.5}/>
        <Arrow a={q} b={p.at(x-.65*y,y+.65*x)} color={blue}/>
        <Point xy={q}/>
      </Chart>,
      legend:<><Key color={blue}>位移方向</Key><Key color={gold}>力</Key></>,
      caption:r`$\mathbf F\cdot\boldsymbol\tau=${[0,1,-1][i]}$`,
      note:['向心力始终垂直于切向，走完整圈也没有做功。','力与逆时针切向同向，单位弧长做功为 1，一圈的功为 $2\\pi$。','力与逆时针切向相反，每个微元贡献都为负，一圈的功为 $-2\\pi$。'][i]
    }
  }),
  green:scene('内部边相消，洞边该往哪边走',[modes('中间一格',['保留','挖空']),modes('显示状态',['逐格绕行','消去公共边'],1)],(hole,done)=>{
    const kept=(x:number,y:number)=>x>=0&&x<3&&y>=0&&y<3&&!(hole&&x===1&&y===1)
    return {
      desc:'九宫格内各格均逆时针走一圈，公共边走向相反。若中心挖空，洞边剩下顺时针方向。',
      plot:<>{seq(9).map(k=>{
        const x=k%3,y=Math.floor(k/3),cx=110+58*x,cy=42+58*y
        if(!kept(x,y))return null
        return <g key={k}>
          <rect x={cx-29} y={cy-29} width={58} height={58} fill={green} fillOpacity=".08" stroke={muted} strokeOpacity=".42"/>
          {[[0,-1],[-1,0],[0,1],[1,0]].map(([u,v],j)=>{
            const shared=kept(x+u,y+v),inner=!shared&&x+u===1&&y+v===1
            if(shared&&done)return null
            const dist=done?29:24
            return <Arrow key={j} a={[cx+dist*u-17*v,cy+dist*v+17*u]} b={[cx+dist*u+17*v,cy+dist*v-17*u]} color={shared?blue:inner?gold:green} width={1.85}/>
          })}
        </g>
      })}</>,
      caption:hole?'外圈逆时针，内圈顺时针':'只有外圈保留下来',
      note:'想象沿箭头行走，区域始终在左手边。'+(done?'把状态切到逐格绕行，观察内边的两次贡献为何互为相反数。':'相邻格子的同一条边有两支蓝色箭头。消去它们，再找剩下的边界。')
    }
  }),
  potential:scene('换一条路，累计的功会改变吗',[range('走完全程的比例',0,1,.6,.025,a=>f(100*a)+'%'),modes('路径',['直线','先横后竖','先竖后横'])],(a,i)=>{
    const p=plane(-.05,1.15,-.05,1.15,true)
    const pos=(t:number):XY=>i===0?[t,t]:i===1?[Math.min(1,2*t),Math.max(0,2*t-1)]:[Math.max(0,2*t-1),Math.min(1,2*t)]
    const [x,y]=pos(a)
    return {
      desc:'三种路径都从原点到点 (1,1)，行走中累计的功可能不同，到终点后相同。',
      plot:<Chart p={p} x={[0,.5,1]} y={[.5,1]}>
        <Guideline pts={trace(60,t=>p.at(...pos(t)))}/>
        <Stroke pts={trace(72,t=>p.at(...pos(a*t)))}/>
        <Point xy={p.at(0,0)}/><Point xy={p.at(1,1)} color={blue}/><Point xy={p.at(x,y)} color={gold}/>
      </Chart>,
      caption:r`$U(${f(x)},${f(y)})-U(0,0)\approx ${f(x*x*y+y*y,5)}$`,
      note:r`场 $(2xy,x^2+2y)$ 有势函数 $U=x^2y+y^2$。把进度拖到最右端再换路线，终点减起点始终是 2。`
    }
  }),
  'surface-one':scene('斜面面积为何大于投影面积',[range('沿 x 的坡度 a',-1.5,1.5,.75,.05),range('沿 y 的坡度 b',-1.5,1.5,.25,.05)],(a,b)=>{
    const s=world(),at=(x:number,y:number):Vec=>[x,y,1.6+a*(x-.5)+b*(y-.5)]
    surface(s,'jade',at,{...glass,u:8,v:8,uLines:2,vLines:2})
    surface(s,'sky',(x,y)=>[x,y,0],{glass:true})
    for(const x of [0,1])for(const y of [0,1])stroke(s,[[x,y,0],at(x,y)],'slate',1.25,{dash:true})
    vector(s,at(.5,.5),scale([-a,-b,1],.6),'sand','n')
    return {
      space:s,
      desc:'单位正方形的正上方是斜着的平行四边形。它的两边叉积垂直斜面，模等于斜面面积。',
      caption:r`$\sqrt{1+a^2+b^2}\approx ${f(Math.hypot(1,a,b),5)}$`,
      note:r`沿两轴抬升得到边向量 $(1,0,a)$ 和 $(0,1,b)$。叉积 $(-a,-b,1)$ 的模就是面积放大倍数。两个坡度都为零时，面积与投影相等。`
    }
  }),
  flux:scene('沿着面吹的风能有多少穿过去',[range('与向上方向的夹角',0,180,45,1,t=>t+'°'),modes('选择法向',['向上','向下'])],(a,i)=>{
    const s=world(),t=angle(a),sign=i?-1:1
    surface(s,'sky',(u,v)=>[2*u-1,2*v-1,0],{glass:true})
    vector(s,[-.58,-.56,0],[0,0,sign],'jade','n')
    vector(s,[0,0,0],[1.2*Math.sin(t),0,1.2*Math.cos(t)],'sand','v')
    stroke(s,[[0,0,1.2*Math.cos(t)],[1.2*Math.sin(t),0,1.2*Math.cos(t)]],'slate',1.4,{dash:true})
    return {
      space:s,
      desc:'速度为橙色，选定的单位法向为绿色。流量的正负取决于速度沿法向的分量。',
      caption:r`总通量约为 $${f(4*1.2*Math.cos(t)*sign,5)}$`,
      note:'正方形面积为 4，速度大小为 1.2。'+(a===90?'速度正好沿面，法向分量为零，换向也不会产生通量。':'先把速度投影到单位法向再乘面积。保持风向不变，单独切换法向，通量就会反号。')
    }
  }),
  oriented:scene('投影面积为何会出现负号',[range('绕 y 轴转过的角度',0,180,40,1,a=>a+'°'),modes('法向方向',['初始向上','反向'])],(a,i)=>{
    const s=world(),c=Math.cos(angle(a)),u=Math.sin(angle(a)),b=i?-1:1
    const at=(x:number,y:number):Vec=>[(x-.5)*c,y-.5,.88-(x-.5)*u]
    surface(s,'jade',at,{glass:true})
    if(a!==90)surface(s,'sky',(x,y)=>[(x-.5)*c,y-.5,0],{glass:true})
    for(const x of [0,1])for(const y of [0,1])stroke(s,[at(x,y),[(x-.5)*c,y-.5,0]],'slate',1,{dash:true})
    vector(s,at(.5,.5),scale([u,0,c],b*.75),'sand','n')
    return {
      space:s,
      desc:'绕水平轴旋转单位面片，蓝色为水平投影，橙色为指定法向。',
      caption:r`$\iint dx\,dy\approx ${f(b*c,5)}$`,
      note:r`真实面积恒为 1，水平投影的几何面积约为 $${f(Math.abs(c),5)}$。有向投影还要看单位法向的竖直分量。`+(a===90?'现在投影刚好退化为一条线。':'只反转法向，蓝色投影形状不会变。')
    }
  }),
  gauss:scene('补上底盘，再把它的通量扣掉',[range('竖向常量 c',-2,2,1,.25),modes('查看面',['上半球面','底圆盘','闭合面'],2)],(a,i)=>{
    const s=world()
    if(i!==1)surface(s,'jade',(u,v)=>cyl(Math.cos(u*pi/2),2*pi*v,Math.sin(u*pi/2)),glass)
    if(i>0)disk(s,0,1,'sky',0,true)
    ring(s,0,1)
    if(i!==1)for(const t of [0,2,4])vector(s,cyl(.8,t,.6),cyl(.4,t,.3),'jade')
    if(i>0)vector(s,[0,0,0],[0,0,-.62],'sky','外法向')
    return {
      space:s,
      desc:'单位上半球体以及用于封口的底盘，底盘的外法向朝下。',
      caption:['半球面','底圆盘','闭合面'][i]+r`的外通量约 $${f([2+a,-a,2][i]*pi,5)}$`,
      note:r`取场 $(x,y,z+c)$，散度恒为 3。闭合面通量 $3\cdot 2\pi/3=2\pi$。底盘向下，贡献 $-c\pi$，于是弧面通量为 $(2+c)\pi$。`
    }
  }),
  stokes:scene('同一条边界，可以换哪一张面',[modes('所选曲面',['平圆盘','上半球']),modes('从上方观察',['逆时针','顺时针'])],(i,j)=>{
    const s=world(),h=j?-1:1
    if(i)surface(s,'jade',(u,v)=>cyl(Math.cos(u*pi/2),2*pi*v,Math.sin(u*pi/2)),glass)
    else disk(s,0,1,'jade',0,true)
    ring(s,0,1,'sky')
    for(let k=0;k<4;k++){
      const a=k*pi/2,pt=cyl(1,a,0)
      vector(s,pt,scale([-pt[1],pt[0],0],h*.38),'sky')
    }
    vector(s,[0,0,i],[0,0,h*.65],'sand','n')
    return {
      space:s,
      desc:'圆周上四个蓝箭头标明行走方向，橙色箭头标明配套的面法向。',
      caption:r`边界环流与旋度通量均为 $${h<0?'-':''}2\pi$`,
      note:r`场 $(-y,x,0)$ 的旋度是 $(0,0,2)$。`+(i?'半球上法向会变，但竖直分量乘面积元正好变成有向水平投影。':'在圆盘上法向恒定，只需乘以有向面积。')+'调换绕行方向，面法向也必须同时换向。'
    }
  }),
  field:scene('向外扩散和绕中心旋转能分开吗',[range('径向系数 a',-1,1,.5,.1),range('旋转系数 b',-1,1,.75,.05)],(a,b)=>{
    const p=plane(-2.5,2.5,-2.5,2.5,true,270,174),grid=seq(5,-2)
    return {
      desc:'每个采样点按相同缩放画出平面速度。径向系数改变净流出，旋转系数改变绕行方向。',
      plot:<Chart p={p} x={[]} axes={false}>
        {grid.map(x=><g key={x}>{grid.map(y=><g key={y}>
          <Point xy={p.at(x,y)} r={2} color={muted}/>
          <Arrow a={p.at(x,y)} b={p.at(x+.155*(a*x-b*y),y+.155*(b*x+a*y))} color={green} width={1.7}/>
        </g>)}</g>)}
      </Chart>,
      caption:r`散度 $${f(2*a)}$，旋度的 z 分量 $${f(2*b)}$`,
      note:r`取场 $(ax-by,bx+ay,0)$。令 $a=0$ 只剩旋转，令 $b=0$ 只剩径向运动。中心点的速度始终为零，但不能据此判断附近各点的运动。`
    }
  }),
} satisfies Collection
