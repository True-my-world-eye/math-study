import {scene,range,modes,r,plane,Chart,Arrow,f,gold,blue,muted,Key,Stroke,Point,Table,type Collection} from '../model'
import {world,surface,stroke,pin} from '../space'

import {Pair,det2} from '../matrix'
export const examples={
  cramer:scene('替掉一列，行列式里还剩哪一项',[modes('替换哪一列',['第一列','第二列']),range('已知解的第一分量 a',-3,3,2)],(i,a)=>{
    const A=[[2,1],[1,2]],B=A.map(([x,y])=>i?[x,a*x+y]:[a*x+y,y])
    return {
      board:<Pair a={A} b={B} names={['A','A_'+(i+1)]} col={i} colB={i}/>,
      caption:r`$x_{${i+1}}=\dfrac{${det2(B)}}{${det2(A)}}=${i?1:a}$`,
      note:r`让右端 $b=aA_1+A_2$，当前 $a=${a}$。用 b 替第 ${i+1} 列，把这列拆开，和另一列重复的那一项行列式为零。剩下的就是相应系数乘原行列式。`
    }
  }),
  'system-rank':scene('把右端拼上去，秩会增加吗',[range('右端 b 的第二分量',-2,4,2),modes('系数矩阵',['两列共线','两列独立'])],(v,i)=>{
    const k=i?1:2,A=[[1,2],[1,k]],B=[[1,2,2],[1,k,v]]
    return {
      board:<Pair a={A} b={B} names={['A','[A\\mid b]']} colB={2}/>,
      caption:r`$r(A)=${i+1}$，$r([A\mid b])=${i||v!==2?2:1}$`,
      note:i?'两列张成整个平面。右端没有增加秩，而且没有自由变量，方程有唯一解。':v===2?'右端在原来的直线上。有两个未知数，只有一个独立约束，故有无穷多解。':'前两列都在 y = x 上，右端不在。加入这一列会增加秩，方程无解。'
    }
  }),
  'null-basis':scene('一次只让一个自由变量取 1',[range('自由变量 s',-2,2,1,.25),range('自由变量 t',-2,2,0,.25)],(s,t)=>{
    return {
      board:<Table columns={['分量','第一支贡献','第二支贡献','合成']} rows={[
        ['x₁',2*s,-t,2*s-t],['x₂',0,3*t,3*t],['x₃',s,0,s],['x₄',0,t,t]
      ]} em={3}/>,
      caption:r`$x=(${f(2*s-t)},${f(3*t)},${f(s)},${f(t)})^T$`,
      note:r`令 $x_3=s,x_4=t$，其余分量由 $x_1=2s-t$ 和 $x_2=3t$ 确定。分别取 $(1,0)$ 和 $(0,1)$，最后两行就是标准基，保证两支解无关。`
    }
  }),
  'particular-system':scene('从一条齐次解直线平移到全部解',[range('方程右端 b',-2,2,1,.25),range('自由参数 t',-1.5,1.5,.5,.25)],(b,t)=>{
    const p=plane(-3.5,3.5,-3.5,3.5,true)
    return {
      desc:'从齐次解直线 x 加 y 等于零平移，得到 x 加 y 等于 b 的所有解。',
      plot:<Chart p={p} x={[-3,0,3]} y={[-3,3]}>
        <Stroke pts={p.graph(x=>-x)} color={muted} dash/>
        <Stroke pts={p.graph(x=>b-x)}/>
        <Arrow a={p.at(0,0)} b={p.at(b,0)} color={blue}/>
        <Arrow a={p.at(b,0)} b={p.at(b+t,-t)} color={gold}/>
        <Point xy={p.at(b+t,-t)} color={gold}/>
      </Chart>,
      legend:<><Key color={blue}>一组特解</Key><Key color={gold}>加上齐次解</Key></>,
      caption:r`$x=${f(b+t)},\quad y=${f(-t)}$`,
      note:r`$x+y=b$。从 $(b,0)$ 出发，加 $(t,-t)$ 不会改变坐标之和。改 b 时整条线平移，改 t 时只沿同一条线移动。`
    }
  }),
  'parameter-system':scene('主元变成零时，先检查等号右边',[range('系数 a',-1,3,1,.25),range('常数 b',0,2,1.5,.25)],(a,b)=>{
    const p=plane(-5,5,-5,5,true),y=a===1?0:(b-1)/(a-1)
    return {
      desc:'直线 x 加 y 等于一与 x 加 ay 等于 b 有一个交点、完全重合或平行分离。',
      plot:<Chart p={p} x={[-4,0,4]} y={[-4,4]}>
        <Stroke pts={p.graph(x=>1-x)} width={3.6}/>
        <Stroke pts={[p.at(b+5*a,-5),p.at(b-5*a,5)]} color={blue} dash/>
        {a!==1&&<Point xy={p.at(1-y,y)} color={gold} r={5}/>}
      </Chart>,
      caption:r`消元得到 $${f(a-1)}y=${f(b-1)}$`,
      note:a!==1?r`主元非零，唯一解 $(x,y)= (${f(1-y,4)},${f(y,4)})$（数值取近似）。`:b===1?'最后一行是 0 = 0，两条直线重合，可自由选一个变量。':'左边为零，右边非零，出现矛盾。保持 a = 1，把 b 调到 1 再看。'
    }
  }),
  'system-from-solutions':scene('写出的条件刚好刻画了这条直线吗',[modes('保留的约束',['只用 x − y = 1','加独立约束','加重复约束']),range('第二平面参数 k',-2,2,1)],(i,k)=>{
    const s=world()
    surface(s,'jade',(u,v)=>[2*u,2*u-1,2*v-1],{glass:true})
    if(i===1)surface(s,'sky',(u,v)=>{const x=2*u,y=2*v-1;return [x,y,k*(1-x+y)]},{glass:true})
    stroke(s,[[0,-1,0],[2,1,0]],'sand',3.4,{through:true})
    pin(s,[1,0,0],'sand','特解')
    return {
      space:s,angle:[-9,25],
      desc:'给定解集是一条直线。一个平面只能包住它，第二个独立平面把交集限制为该直线。',
      caption:i===1?'两个独立约束，解集恰为直线':'仍有多余的解，得到一整个平面',
      note:r`目标是 $(1+t,t,0)$。`+(i===1?r`第二式写为 $k(x-y)+z=k$，当前 $k=${k}$。减去第一式的 k 倍，仍是 $z=0$。`:i===2?r`加上 $k(x-y)=k$，无论 $k=${k}$ 取何值，都没有新增约束。`:'缺少对第三个坐标的限制。切换到第二个约束，再调 k。')
    }
  }),
  'common-solutions':scene('叠放两行和直接相加有什么不同',range('第二行的系数 k',-2,2,1,.25),k=>{
    const p=plane(-2.5,2.5,-2.5,2.5,true)
    return {
      desc:'一个约束是 x 等于零，另一个是负 x 加 ky 等于零。比较两个解集的交集与把两行相加后的解集。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        <Stroke pts={[p.at(0,-2.5),p.at(0,2.5)]} width={4}/>
        <Stroke pts={[p.at(-2.5*k,-2.5),p.at(2.5*k,2.5)]} color={blue} dash/>
        {k===0?<rect x={p.left} y={p.top} width={p.right-p.left} height={p.bottom-p.top} fill={gold} opacity=".15"/>:<Stroke pts={p.graph(()=>0)} color={gold}/>}
        <Point xy={p.at(0,0)}/>
      </Chart>,
      legend:<><Key>x = 0</Key><Key color={blue}>−x + ky = 0</Key><Key color={gold}>相加后</Key></>,
      caption:k?'公共解只有零向量':'公共解是整条纵轴',
      note:k?'把两式直接相加只剩 $ky=0$，横轴上的点都能通过。比如 $(1,0)$ 并不同时满足原式。':'两行恰好相反，直接相加就成了恒等式，平面中的每个点都满足。'
    }
  }),
} satisfies Collection
