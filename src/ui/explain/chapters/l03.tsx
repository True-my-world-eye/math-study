import {scene,range,modes,f,r,plane,Chart,angle,Stroke,Arrow,Guideline,Point,green,blue,gold,muted,Table,pct,type Collection} from '../model'
import {world,type Vec,surface,glass,vector,scale,plus,pin,stroke} from '../space'

export const examples={
  span:scene('两支向量能到达哪些位置',[range('第一支的系数 s',-1.5,1.5,.8,.1),range('第二支的系数 t',-1.5,1.5,-.4,.1)],(a,b)=>{
    const s=world(),o:Vec=[0,0,0],u:Vec=[a,a,0],q:Vec=[a,a+b,b]
    surface(s,'jade',(v,w)=>[3*v-1.5,3*v+3*w-3,3*w-1.5],{...glass,u:12,v:12,vLines:2,uLines:2})
    vector(s,o,u,'sky')
    vector(s,u,[0,b,b],'jade')
    vector(s,o,q,'sand','和')
    return {
      space:s,angle:[19,29],
      desc:'平行四边形法则把两支向量的倍数相加，和向量的终点留在同一平面。',
      caption:r`$sa+tb=(${f(a)},${f(a+b)},${f(b)})^T$`,
      note:r`两支向量为 $(1,1,0)^T$ 与 $(0,1,1)^T$。第一、三坐标就是两个系数，中间坐标必须是它们的和。改变系数也到不了平面外。`
    }
  }),
  independent:scene('同一个目标有几套表示法',[range('第二列高度 h',-1,1,0,.1),range('给第二个系数加 t',-2,2,.5,.1)],(h,t)=>{
    const p=plane(-2.25,3.25,-2.2,2.2,true)
    return {
      desc:'第一列固定为一零，第二列为一和 h。改变系数却保持两者和为一，观察输出能否留在同一个点。',
      plot:<Chart p={p} x={[-2,0,1,2,3]} y={[-2,-1,1,2]}>
        <Arrow a={p.at(0,0)} b={p.at(1-t,0)} color={blue}/>
        <Arrow a={p.at(1-t,0)} b={p.at(1,t*h)} color={green}/>
        <Point xy={p.at(1,0)} color={gold} open r={7}/><Point xy={p.at(1,t*h)} color={gold}/>
      </Chart>,
      caption:r`$(1-t)a+tb=(1,${f(t*h)})^T$`,
      note:r`$a=(1,0)^T$，$b=(1,h)^T$。`+(h===0?'任意 t 都能拼回橙色圆圈，系数不唯一。两套表示相减就得到非平凡的零组合。':'两列不再共线。只在 t 为零时，才能拼出目标向量 a。')
    }
  }),
  'max-independent':scene('逐列决定保留还是舍去',[range('检查到第几列',1,5,3),modes('列的顺序',['从 a 开始','先看 b'])],(n,i)=>{
    const columns=i?['b','a','c','d','e']:['a','b','c','d','e']
    const names:Record<string,string>={a:'(1, 0, 0)',b:'(2, 0, 0)',c:'(0, 1, 0)',d:'(1, 1, 0)',e:'(0, 0, 1)'}
    const choices=[true,false,true,false,true]
    return {
      board:<Table columns={['列','向量分量','处理']} rows={columns.map((v,j)=>[v,names[v],j>=n?'待检查':choices[j]?'保留':'可表示'])} active={n-1}/>,
      caption:'已保留 '+columns.slice(0,n).filter((_,j)=>choices[j]).join('、'),
      note:['首列非零，保留它。','与第一支共线，没有增加新方向。','新增沿第二坐标轴的方向。','前面保留的两列已经能拼出它。','前三个坐标方向都已具备，原向量组的秩是 3。换顺序可得到另一组极大无关组。'][n-1]
    }
  }),
  'equivalent-group':scene('两个平面秩相同，向量组就等价吗',range('第二个平面的倾角',0,180,60,1,a=>a+'°'),a=>{
    const s=world(),t=angle(a),q:Vec=[0,Math.cos(t),Math.sin(t)],o:Vec=[0,0,0],b:Vec=[1,0,0]
    surface(s,'jade',(x,y)=>[2.4*x-1.2,2.4*y-1.2,0],{glass:true})
    if(a%180)surface(s,'sky',(x,y)=>plus(scale(b,x*2.4-1.2),scale(q,2*y-1)),{glass:true})
    vector(s,o,b,'sand','共用列');vector(s,o,[0,1,0],'jade');vector(s,o,q,'sky')
    return {
      space:s,angle:[-23,26],
      desc:'两组列各含两个无关向量，第二个平面绕第一坐标轴旋转。合并后的秩取决于平面是否重合。',
      caption:r`两组各秩 2，合并秩为 $${a%180?3:2}$`,
      note:a%180?'蓝色向量有非零竖直分量，第一组无法表示它。两组张成的空间不同。':'两个平面重合，两组能够互相表示。即使第二支反向，张成的空间也没有变化。'
    }
  }),
  'inner-product':scene('把残差缩到最短',range('直线上点的系数 t',-.5,2,1,.05),t=>{
    const p=plane(-1.5,4.5,-1.4,3.4,true),a=p.at(t*2,t),v=p.at(2,3),len=Math.hypot(2-2*t,3-t)
    return {
      desc:'固定向量终点到一条过原点直线的距离，在残差与直线垂直时最小。',
      plot:<Chart p={p} x={[-1,0,1,2,3,4]} y={[-1,1,2,3]}>
        <Stroke pts={p.graph(x=>x/2)} color={blue}/>
        <Arrow a={p.at(0,0)} b={v}/><Stroke pts={[a,v]} color={gold} width={3}/>
        <Point xy={a} color={gold}/>
      </Chart>,
      caption:r`残差长约 $${f(len,5)}$，内积 $${f(7-5*t)}$`,
      note:r`取 $u=(2,1)$，$v=(2,3)$。要让橙线与 u 垂直，解 $u^T(v-tu)=7-5t=0$。`+(t===1.4?'当前恰好是投影点。':'调节 t 直到内积为零。')
    }
  }),
  schmidt:scene('从第二支里扣掉第一支的投影',[range('已扣去的投影比例',0,1,.6,.05,v=>pct(v)),modes('第二支',['不共线','共线'])],(t,i)=>{
    const p=plane(-1,3.2,-1.25,3.1,true),v=i?[2,2]:[1,3],x=v[0]-2*t,y=v[1]-2*t
    return {
      desc:'第一支为 (1,1)，蓝色为原第二支，橙色为减去部分投影后的第二支，最终正交或退化为零。',
      plot:<Chart p={p} x={[-1,0,1,2,3]} y={[-1,1,2,3]}>
        <Arrow a={p.at(0,0)} b={p.at(v[0],v[1])} color={blue}/>
        <Guideline pts={[p.at(v[0],v[1]),p.at(x,y)]}/>
        <Arrow a={p.at(0,0)} b={p.at(x,y)} color={gold}/>
        <Arrow a={p.at(0,0)} b={p.at(1,1)}/>
      </Chart>,
      caption:r`与第一支的内积 $${f(x+y)}$`,
      note:r`第一支 $(1,1)$，投影为 $(2,2)$。`+(t<1?'把比例推到 100%，检查剩余向量。':i?'剩下零向量，不能再单位化。原来的两支线性相关。':'剩下 $(-1,1)$，与第一支正交。两支各自除以长度才是标准正交组。')
    }
  }),
  orthogonal:scene('转动或反射后，长度和夹角保留吗',[range('转角',0,360,45,1,a=>a+'°'),modes('变换',['旋转','先反射再旋转','再拉长第一列'])],(a,i)=>{
    const p=plane(-2.15,2.15,-2.15,2.15,true),c=Math.cos(angle(a)),s=Math.sin(angle(a)),u=i===2?2:1,v=i===1?-1:1
    return {
      desc:'两列都互相垂直，第三种变换让第一列长度不再为一。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(1)-p.X(0)} stroke={muted} strokeDasharray="4 3" fill="none"/>
        <Arrow a={p.at(0,0)} b={p.at(u*c,u*s)}/><Arrow a={p.at(0,0)} b={p.at(-v*s,v*c)} color={blue}/>
      </Chart>,
      caption:r`$Q^TQ=\operatorname{diag}(${u*u},1)$，$\det Q=${u*v}$`,
      note:i===2?'两列虽然正交，但绿色一列长度为 2。矩阵不再保持所有向量的长度。':'每列都是单位向量，且内积是 0。'+(i?'反射改变朝向，行列式为负，仍是正交变换。':'改变角度，两列依旧组成标准正交基。')
    }
  }),
  'vector-space':scene('平行移动后，集合对加法还封闭吗',range('平面方程右端 c',-1,1,.5,.1),c=>{
    const s=world()
    surface(s,'jade',(u,v)=>{const x=u*2-1,y=v*2-1;return [x,y,c-x-y]},glass)
    const a:Vec=[1,0,c-1],b:Vec=[0,1,c-1],o:Vec=[0,0,0],q=plus(a,b)
    vector(s,o,a,'sky','a');vector(s,o,b,'jade','b')
    stroke(s,[a,q,b],'slate',1.3,{dash:true,through:true})
    vector(s,o,q,'sand','和');pin(s,o,'ink','O')
    return {
      space:s,angle:[-25,19],
      desc:'平面 x 加 y 加 z 等于常数。各取两个向量相加，观察和向量终点是否仍在平面上。',
      caption:r`$a+b$ 的三个分量相加为 $${f(2*c)}$`,
      note:c?'原集合要求三个分量之和为 '+f(c)+'。相加后变成两倍，而且集合里没有零向量，不能成为向量子空间。':'右端为零。两个解相加、对解数乘都保留零和条件，得到二维子空间。'
    }
  }),
  transition:scene('基在变，同一个向量的坐标怎么变',range('第二支新基的横坐标 k',-1,2,.5,.1),a=>{
    const p=plane(-2.3,4.4,-.8,2.8,true),x=2-2*a
    return {
      desc:'旧基为标准基，新基第一支不动，第二支发生剪切。固定向量 (2,2)，用不同的两支基拼出它。',
      plot:<Chart p={p} x={[-2,0,2,4]} y={[1,2]}>
        <Arrow a={p.at(0,0)} b={p.at(1,0)} color={blue}/>
        <Arrow a={p.at(0,0)} b={p.at(a,1)} color={blue}/>
        <Guideline pts={[p.at(0,0),p.at(x,0),p.at(2,2)]} color={gold}/>
        <Arrow a={p.at(0,0)} b={p.at(2,2)}/>
        <Point xy={p.at(x,0)} color={gold}/>
      </Chart>,
      caption:r`新坐标为 $(${f(x)},2)^T$`,
      note:r`新基列为 $(1,0)^T$ 和 $(${f(a)},1)^T$。要凑出 $(2,2)^T$，第二支用两份，第一支补 $2-2k$ 份。新坐标等于过渡矩阵的逆乘旧坐标。`
    }
  }),
} satisfies Collection
