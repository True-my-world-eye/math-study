import {scene,range,modes,r,plane,Chart,Arrow,f,par,gold,blue,Guideline,Key,angle,Point,Steps,type Collection} from '../model'

import {Product,Pair,tex,times,diag,Matrix,matPow} from '../matrix'
export const examples={
  'mat-multiply':scene('谁先作用，先读哪一列',[modes('乘法次序',['AB','BA']),modes('查看哪个元素',['第 1 行 1 列','第 1 行 2 列','第 2 行 1 列','第 2 行 2 列'],1)],(s,k)=>{
    const A=[[1,2],[0,1]],B=[[2,0],[1,1]],j=k%2,i=Math.floor(k/2)
    const a=s?B:A,b=s?A:B,C=times(a,b),names=s?['B','A','BA']:['A','B','AB']
    return {
      board:<Product a={a} b={b} i={i} j={j} labels={names}/>,
      caption:r`第 ${j+1} 列是 $(${C[0][j]},${C[1][j]})^T$`,
      note:r`先让 $${names[1]}$ 作用于 $e_{${j+1}}$，得到它的蓝色列，再左乘 $${names[0]}$。高亮行与列的内积决定所选位置。换序后，同一位置未必是同一个数。`
    }
  }),
  symmetric:scene('为何反对称部分对二次型没有贡献',[range('反对称分量 k',-4,4,2),range('向量的第二个分量 t',-3,3,1)],(k,t)=>{
    const A=[[2,1+k],[1-k,3]],K=[[0,k],[-k,0]]
    return {
      board:<Pair a={A} b={K} names={['A','K=(A-A^T)/2']} mark="取出"/>,
      caption:r`$x^TAx=2+2t+3t^2=${2+2*t+3*t*t}$`,
      note:r`取 $x=(1,${t})^T$。在 $x^TKx$ 中两项为 $${k*t}$ 和 $${-k*t}$，恰好相消。固定向量，改变 k，看二次型是否改变。`
    }
  }),
  'mat-power':scene('平方就消失的矩阵，为什么能简化高次幂',[range('幂次 n',1,10,4),modes('计算对象',['N','I + N','I − N'],1)],(n,i)=>{
    const A=i===0?[[0,1],[0,0]]:[[1,i===1?1:-1],[0,1]],name=['N','(I+N)','(I-N)'][i]
    return {
      board:<Pair a={A} b={matPow(A,n)} names={[name,name+'^{'+n+'}']} rowB={0} colB={1}/>,
      caption:i?r`$${name}^{${n}}=I${i===1?'+':'-'}${n}N$`:n===1?'第一步把纵分量移到横轴':'两步之后，所有向量都到达原点',
      note:r`$N(x,y)^T=(y,0)^T$，所以 $N^2=0$。`+(i?'二项式展开中的二次及更高次项全都消失，只需要保留常数项和一次项。':'只在第 1 次作用时可能留下非零分量，再做一次就全为零。')
    }
  }),
  inverse:scene('逆矩阵该从哪一侧乘',modes('尝试求解 AXB = I',['左右各消一个','交换两个逆的次序']),i=>{
    const A=[[1,1],[0,1]],B=[[1,0],[2,1]],U=[[1,-1],[0,1]],V=[[1,0],[-2,1]]
    const X=i?times(V,U):times(U,V)
    return {
      board:<Pair a={X} b={times(times(A,X),B)} names={['X','AXB']}/>,
      caption:i?r`$X=B^{-1}A^{-1}$，代回不等于 I`:r`$X=A^{-1}B^{-1}$，代回得到 I`,
      note:r`取 $A=${tex(A)}$，$B=${tex(B)}$。要让 $A^{-1}$ 与 $A$ 相邻，须从左侧消 A。B 在未知量右边，就从右侧消。`
    }
  }),
  adjoint:scene('原矩阵降一秩，伴随矩阵还剩什么',range('原矩阵的秩',0,3,2),k=>{
    const [a,b,c]=[k>0?2:0,k>1?3:0,k>2?4:0]
    return {
      board:<Pair a={diag(a,b,c)} b={diag(b*c,a*c,a*b)} names={['A','A^*']}/>,
      caption:r`$r(A)=${k}$，$r(A^*)=${[0,0,1,3][k]}$`,
      note:'这里取三阶对角矩阵。伴随矩阵每个对角元等于其余两个对角元之积。'+(k===2?'只有一个二阶子式非零。':k===3?'原矩阵可逆，伴随矩阵也可逆。':'所有二阶子式都消失了。')
    }
  }),
  elementary:scene('同一个初等矩阵，左乘和右乘各改哪里',[modes('乘法方向',['左乘','右乘']),range('倍数 k',-3,3,3)],(i,k)=>{
    const A=[[1,2],[3,4]],E=[[1,0],[k,1]]
    return {
      board:<Pair a={A} b={i?times(A,E):times(E,A)} names={['A',i?'AE':'EA']} rowB={i?undefined:1} colB={i?0:undefined}/>,
      caption:i?r`$C_1\gets C_1+kC_2$`:r`$R_2\gets R_2+kR_1$`,
      note:r`取 $E=${tex(E)}$。`+(i?'右乘时读取 E 的第一列，它告诉我们第一列中要加进多少第二列。':'左乘时读取 E 的第二行，它告诉我们第二行中要加进多少第一行。')
    }
  }),
  rank:scene('一行能否被前两行消掉',[range('右下角参数 a',-2,4,2),modes('消元进度',['原矩阵','先减第一行','再减第二行'],2)],(a,i)=>{
    const row=[[1,2,1],[0,1,1],[1,3,a]],dest=[row[2],[0,1,a-1],[0,0,a-2]][i]
    return {
      board:<div className="live-pair"><Matrix data={[row[0],row[1],dest]} name={['A','R_3-R_1','R_3-R_1-R_2'][i]} row={2}/></div>,
      caption:i===2?'阶梯形有 '+(a===2?2:3)+' 个非零行':'追踪第三行的变化',
      note:r`前两行的首个非零元已经错开。`+(i===0?'从第三行减去第一行，先消掉第一列。':i===1?'从现在的第三行再减第二行。':'最后一个数是 $a-2$。只有 a 取 2 时，第三行才完全依赖前两行。')
    }
  }),
  'rank-one':scene('平面的所有输入，最后落在哪条线上',[range('输入第一分量 x',-2,2,1,.1),range('输入第二分量 y',-2,2,.5,.1)],(x,y)=>{
    const p=plane(-4.5,4.5,-4.5,4.5,true),m=x-y
    return {
      desc:'秩一变换先求两个坐标的差，再沿固定方向输出，所有输出向量在一条直线上。',
      plot:<Chart p={p} x={[-4,0,4]} y={[-4,4]}>
        <Guideline pts={[p.at(-4.5,-4.5),p.at(4.5,4.5)]}/>
        <Arrow a={p.at(0,0)} b={p.at(x,y)} color={blue}/>
        <Arrow a={p.at(0,0)} b={p.at(m,m)} color={gold}/>
      </Chart>,
      legend:<><Key color={blue}>输入</Key><Key color={gold}>输出</Key></>,
      caption:r`$A(x,y)^T=(${f(m)},${f(m)})^T$`,
      note:r`取 $A=uv^T$，$u=(1,1)^T$，$v=(1,-1)^T$。先算 $x-y=${f(m)}$，再用它缩放 u。令两个输入分量相同，结果落到零向量。`
    }
  }),
  'rank-product':scene('两次秩一投影，最后的秩还能是零吗',range('第二次投影的方向角',0,180,90,1,v=>v+'°'),a=>{
    const p=plane(-2.4,2.4,-2.4,2.4,true),x=Math.cos(angle(a)),y=Math.sin(angle(a))
    return {
      desc:'第一次投影固定落在水平轴，第二次将它投影到转动的直线上。两轴垂直时输出为零。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        <Guideline pts={[p.at(-3*x,-3*y),p.at(3*x,3*y)]}/>
        <Guideline pts={[p.at(2,1),p.at(2,0),p.at(2*x*x,2*x*y)]}/>
        <Point xy={p.at(2,1)}/>
        <Arrow a={p.at(0,0)} b={p.at(2,0)} color={blue}/>
        <Arrow a={p.at(0,0)} b={p.at(2*x*x,2*x*y)} color={gold}/>
      </Chart>,
      legend:<><Key color={blue}>B 的输出</Key><Key color={gold}>AB 的输出</Key></>,
      caption:r`$r(A)=r(B)=1$，$r(AB)=${a===90?0:1}$`,
      note:'输入取 $(2,1)^T$。B 把任何输入投到横轴。'+(a===90?'横轴恰好是 A 的零空间，所有输入都被 AB 消掉。':'横轴上仍存在向量经 A 后非零，所以乘积的像是一条直线。')
    }
  }),
  block:scene('分块上三角方程，从哪一行回代',[range('耦合系数 b',-3,3,1),range('右上分量 u',-2,6,4)],(b,u)=>{
    const x=u-2*b
    return {
      board:<Steps lines={[
        ['分块方程',r`$${tex([[1,b],[0,2]])}\binom xy=\binom{${u}}4$`],
        ['先看下行',r`$2y=4\Rightarrow y=2$`],
        ['代回上行',r`$x=${u}-${par(b)}\cdot 2=${x}$`]
      ]} active={2}/>,
      caption:r`$M^{-1}=${tex([[1,-b/2],[0,.5]])}$`,
      note:r`把各块缩小到一阶。右上块的负号来自回代时移项，放回一般方阵就得到 $-A^{-1}BD^{-1}$，顺序由从右往左的运算决定。`
    }
  }),
} satisfies Collection
