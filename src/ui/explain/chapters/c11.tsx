import {scene,range,modes,f,r,angle,pi,type Collection} from '../model'
import {world,scale,vector,type Vec,stroke,surface,pin,glass,axis,cyl,ring,dot3,cross3,plus,path3,disk} from '../space'

export const examples={
  'dot-space':scene('把方向向量拉长，投影会变吗',[range('方向向量的长度',1,6,2,.5),modes('选一个方向',['向东','向西','正交','同向'])],(k,i)=>{
    const s=world(),a:Vec=[3,4,0],u:Vec=[[1,0,0],[-1,0,0],[.8,-.6,0],[.6,.8,0]][i] as Vec,o:Vec=[0,0,0]
    const v=scale(u,k),m=dot3(a,u),p=scale(u,m)
    stroke(s,[scale(u,-4),scale(u,6)],'slate',1.1,{dash:true})
    stroke(s,[a,p],'slate',1.35,{dash:true})
    vector(s,o,a,'jade','a')
    vector(s,o,v,'sky','b')
    stroke(s,[o,p],'sand',3.2)
    pin(s,p,'sand')
    return {
      space:s,angle:[0,80],
      desc:'在 a 与 b 所在的平面内，橙线表示向量 a 在方向 b 上的投影，虚线是垂线。',
      caption:r`$a\cdot b=${f(m*k)}$，标量投影 $${f(m)}$`,
      note:r`固定 $a=(3,4,0)$，把点积除以方向向量的长度 $${f(k)}$。`+(i===1?'投影落在 b 的反方向，因此标量投影有负号。':'保持方向不变，伸缩 b，标量投影保持不变。')
    }
  }),
  cross:scene('交换两条边，法向和面积各怎样变',[range('夹角',0,180,65,1,x=>x+'°'),modes('叉积顺序',['a × b','b × a'])],(a,i)=>{
    const s=world(),x:Vec=[1.8,0,0],y:Vec=[Math.cos(angle(a)),Math.sin(angle(a)),0],o:Vec=[0,0,0]
    const v=i?cross3(y,x):cross3(x,y)
    surface(s,'jade',(u,t)=>plus(scale(x,u),scale(y,t)),{glass:true})
    vector(s,o,x,'sky','a');vector(s,o,y,'jade','b')
    vector(s,o,v,'sand',a%180?'法向':'零向量')
    return {
      space:s,
      desc:'两个向量张成平行四边形，橙色叉积垂直于底面，大小等于平行四边形的面积。',
      caption:r`底面积约 $${f(Math.abs(v[2]),5)}$，叉积的 z 分量约 $${f(v[2],5)}$`,
      note:r`两条边长为 1.8 和 1。面积 $1.8\sin\theta$。`+(a%180?'换顺序只改变法向，面积保持不变。':'两条边共线，叉积为零，不能提供非零法向。')
    }
  }),
  plane:scene('沿着面内的两个方向走',[range('横向增量 t',-1,1,.5,.05),range('上升量 h',-1,1,.5,.05)],(t,h)=>{
    const s=world(),P:Vec=[1,2,3],Q:Vec=[1+t,2+2*t,3+h]
    const pos=(u:number,v:number):Vec=>[1+u,2+2*u,3+v]
    surface(s,'jade',(u,v)=>pos(2*u-1,3*v-1.5),{...glass,u:12,v:12,vLines:3})
    vector(s,P,[2,-1,0],'sand','n')
    stroke(s,[P,pos(t,0),Q],'sky',2,{through:true})
    pin(s,P,'ink','P')
    pin(s,Q,'sky',Math.hypot(t,h)>.22?'Q':undefined)
    return {
      space:s,angle:[30,20],
      desc:'平面上的定点 P 和动点 Q。橙色法向与面内每个方向都垂直。',
      caption:r`$Q=(${f(Q[0])},${f(Q[1])},${f(Q[2])})$`,
      note:r`相对 $P=(1,2,3)$ 移动 $(t,2t,h)$。与 $(2,-1,0)$ 点积恒为零，故 $2x-y=0$。法向没有竖直分量，改变高度也不会离开这个面。`
    }
  }),
  'line-relations':scene('方向与法向垂直，直线就一定在面内吗',[range('起点满足 x + y = c',0,2,1.5,.1),modes('方向',['(1, −1, 0)','(1, 0, 0)'])],(c,i)=>{
    const s=world(),at=(t:number):Vec=>[c/2+t,c/2+(i?0:-t),0]
    surface(s,'jade',(u,v)=>[2*u-.5,1.5-2*u,2*v-1],{...glass,u:12,v:12,vLines:3})
    stroke(s,[at(-1),at(1)],'sand',2.5,{through:true})
    pin(s,at(0),'ink','起点')
    if(i)pin(s,at(1-c),'sand',Math.abs(1-c)>.25?'交点':undefined)
    vector(s,[.5,.5,-.8],[.7,.7,0],'sky','n')
    return {
      space:s,angle:[-28,26],
      desc:'绿色为平面 x 加 y 等于一。换方向和起点，观察直线在面内、平行或相交。',
      caption:i?'恰交于一点':c===1?'整条直线都在面内':'直线与平面平行且不重合',
      note:i?r`此时法向与方向点积为 1。沿直线有 $x+y=${f(c)}+t$，代入平面得到 $t=${f(1-c)}$。`:r`法向与方向点积为零，沿直线 $x+y$ 恒为 $${f(c)}$。它是否为 1 才决定整条直线是否在面内。`
    }
  }),
  distance:scene('面上换一个起点，垂直分量变吗',[range('面内移动 t',-1.5,1.5,.8,.05),range('点 P 的高度 h',-2,2,1.5,.1)],(t,h)=>{
    const s=world(),P:Vec=[0,0,h],A:Vec=[t,.4,0],o:Vec=[0,0,0]
    surface(s,'jade',(u,v)=>[3.4*u-1.7,2.4*v-1.2,0],{...glass,u:12,v:12,vLines:3})
    stroke(s,[A,P],'sky',2.7,{through:true})
    stroke(s,[A,o],'slate',1.3,{through:true,dash:true})
    stroke(s,[o,P],'sand',3.2,{through:true})
    pin(s,P,'sand','P');pin(s,A,'sky','A')
    return {
      space:s,
      desc:'水平面内的点 A 可移动，斜线 AP 的长度会变，点 P 到平面的距离只取决于高度的绝对值。',
      caption:r`$|AP|\approx${f(Math.hypot(t,.4,h),4)}$，垂距 $${f(Math.abs(h))}$`,
      note:r`取向上单位法向量，沿该方向的分量是 $${f(h)}$。垂距取绝对值。试把 P 移到平面下方，再改变面内的 A。`
    }
  }),
  quadrics:scene('旋转抛物线，保留下来的是哪个距离',[range('旋转角度',0,360,112,1,a=>a+'°'),range('到轴距离 r',0,1.4,1,.05)],(a,h)=>{
    const s=world(),at=(u:number,v:number)=>cyl(u,v,u*u),t=angle(a)
    if(a>0)surface(s,'jade',(u,v)=>at(u*1.4,v*t),glass)
    stroke(s,path3(u=>at(u*1.4,t)),'sand',2.7,{through:true})
    stroke(s,path3(u=>at(u*1.4,0)),'ink',1.4,{dash:true})
    axis(s,[0,0,0],[0,0,2.3],'z')
    ring(s,h*h,h,'sky',true)
    stroke(s,[[0,0,h*h],at(h,t)],'sky',2.2,{through:true})
    pin(s,at(h,t),'sand')
    return {
      space:s,
      desc:'抛物线的右半支绕竖轴转动，蓝色的等高圆记录同一个点的轨迹。',
      caption:r`$x^2+y^2=r^2=${f(h*h,4)}=z$`,
      note:r`当前 $(x,y)$ 约为 $(${f(h*Math.cos(t))},${f(h*Math.sin(t))})$。旋转改变两坐标，保持高度与到轴距离。转满一圈得到旋转抛物面。`
    }
  }),
  'surface-types':scene('把双曲面从下往上切',[range('截面高度 h',-2,2,.5,.05),modes('曲面类型',['单叶','双叶'])],(h,i)=>{
    const s=world(),R=Math.sqrt(Math.max(0,h*h+(i?-1:1)))
    if(!i)surface(s,'jade',(u,v)=>{const z=4*u-2;return cyl(Math.hypot(1,z),v*2*pi,z)},glass)
    else for(const j of [-1,1])surface(s,'jade',(u,v)=>cyl(u*Math.sqrt(3),v*2*pi,j*Math.sqrt(1+3*u*u)),glass)
    axis(s,[0,0,-2.1],[0,0,2.45],'z')
    surface(s,'sky',(u,v)=>[4.8*u-2.4,4.8*v-2.4,h],{glass:true,alpha:.27})
    if(R)disk(s,h,R,'sand')
    if(i&&Math.abs(h)===1)pin(s,[0,0,h],'sand','顶点')
    return {
      space:s,angle:[-23,16],
      desc:'水平面扫过单叶或双叶双曲面。橙色圆片的边缘是交线。',
      caption:R?r`交线圆的半径约 $${f(R,4)}$`:Math.abs(h)===1?'截面退化为一个点':'此处没有实交线',
      note:i?r`双叶满足 $r^2=h^2-1$。当 $|h|<1$，平方不可能是负数，两叶之间有空隙。`:r`单叶满足 $r^2=1+h^2$。每个高度都有圆，腰部在 $h=0$，半径仍为 1。`
    }
  }),
  projection:scene('把斜着的圆竖直投到平面上',[range('沿圆走过的角度',0,360,42,1,a=>a+'°'),modes('视角',['斜看','俯视'])],(a,i)=>{
    const s=world(),pt=(t:number):Vec=>[Math.SQRT2*Math.cos(t),2*Math.sin(t),Math.SQRT2*Math.cos(t)]
    const tilt=path3(k=>pt(2*pi*k)),flat=([x,y]:Vec):Vec=>[x,y,0]
    surface(s,'jade',(u,v)=>scale(pt(v*2*pi),u),{u:2,v:64,rim:false,glass:true})
    stroke(s,tilt,'jade',2.1);stroke(s,tilt.map(flat),'sky',2.2)
    for(let j=0;j<12;j++){const x=pt(j*pi/6);stroke(s,[x,flat(x)],'slate',1,{dash:true})}
    const q=pt(angle(a))
    stroke(s,[q,flat(q)],'sand',3.1,{through:true})
    pin(s,q,'sand');pin(s,flat(q),'sky')
    return {
      space:s,angle:i?[0,89]:[-30,14],
      desc:'球面和平面 z 等于 x 的截圆及其沿竖直方向投到 xy 面上的椭圆。',
      caption:r`投影约为 $(${f(q[0])},${f(q[1])})$`,
      note:r`圆上的点同时满足 $x^2+y^2+z^2=4$ 与 $z=x$。消掉高度后 $2x^2+y^2=4$，半轴分别为 $\sqrt2$ 和 2。`
    }
  }),
  'tangent-plane':scene('同一张球面，为什么有时算不出法向量',[range('沿纬圈移动',0,360,40,1,a=>a+'°'),modes('定义方程',['F = 0','F² = 0'])],(a,i)=>{
    const s=world(),t=angle(a),h=.6,P=cyl(.8,t,h)
    const u:Vec=[-Math.sin(t),Math.cos(t),0],v=cross3(P,u)
    surface(s,'jade',(q,w)=>cyl(Math.cos((q-.5)*pi),w*2*pi,Math.sin((q-.5)*pi)),glass)
    surface(s,'sky',(q,w)=>plus(P,plus(scale(u,1.55*(q-.5)),scale(v,1.55*(w-.5)))),{glass:true})
    stroke(s,[[0,0,0],P],'slate',1.4,{dash:true,through:true})
    if(!i)vector(s,P,scale(P,.73),'sand','n')
    pin(s,P,'sand','P')
    return {
      space:s,
      desc:'单位球面的切平面保持不变，方程换成平方后，由该表示算出的梯度变成零。',
      caption:i?r`$\nabla(F^2)=2F\nabla F=0$`:r`$\nabla F=2P$，$|\nabla F|=2$`,
      note:r`$F=x^2+y^2+z^2-1$。`+(i?'定义方程的梯度退化，并不表示切平面消失。换回 F，橙色法向量重新出现。':'切平面垂直于半径。图中只示意法向，箭头按比例缩短。')
    }
  }),
} satisfies Collection
