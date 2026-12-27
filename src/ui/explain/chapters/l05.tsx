import {scene,range,modes,Steps,r,f,plane,Chart,Arrow,angle,Guideline,blue,gold,Key,Table,type Collection} from '../model'

import {Matrix,Pair,diag,times,tex} from '../matrix'
export const examples={
  reconstruct:scene('先用已知输入拼出单位向量',[modes('要还原的列',['第一列','第二列']),range('第一个特征值 λ',-3,5,3)],(i,a)=>{
    const s=i?-1:1,u=(a+s)/2,v=(a-s)/2
    return {
      board:<Steps lines={[
        ['已知输入',r`$p=(1,1)^T$，$q=(1,-1)^T$`],
        ['已知输出',r`$Ap=${a}p$，$Aq=q$`],
        ['拼出单位向量',r`$e_{${i+1}}=(p${i?'-':'+'}q)/2$`],
        ['同样组合输出',r`$Ae_{${i+1}}=(${a}p${i?'-':'+'}q)/2$`],
        ['得到这一列',r`$(${f(u)},${f(v)})^T$`]
      ]} active={4}/>,
      caption:r`$A=\begin{pmatrix}${f((a+1)/2)} & ${f((a-1)/2)}\\${f((a-1)/2)} & ${f((a+1)/2)}\end{pmatrix}$`,
      note:'用两列相加检验 $Ap$，相减检验 $Aq$。'+(a===0?'虽然 A 奇异，两个输入仍线性无关，照样能唯一还原 A。':'把特征值调到 0，观察还能否还原矩阵。')
    }
  }),
  eigen:scene('变换前后，还在同一条直线上吗',range('输入向量的方向角',0,360,45,1,x=>x+'°'),a=>{
    const p=plane(-2.25,2.25,-2.25,2.25,true),x=Math.cos(angle(a)),y=Math.sin(angle(a))
    return {
      desc:'变换把第一分量加倍，第二分量反向。输入位于坐标轴上时，输出仍与它共线。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        <Guideline pts={[p.at(-3*x,-3*y),p.at(3*x,3*y)]}/>
        <Arrow a={p.at(0,0)} b={p.at(2*x,-y)} color={gold} width={3.7}/>
        <Arrow a={p.at(0,0)} b={p.at(x,y)} color={blue}/>
      </Chart>,
      legend:<><Key color={blue}>原向量</Key><Key color={gold}>变换后</Key></>,
      caption:a%90?'当前方向不是特征方向':a%180?'反向，特征值为 −1':'同向伸长，特征值为 2',
      note:r`用 $A=\operatorname{diag}(2,-1)$ 作用于单位向量，输出约为 $(${f(2*x)},${f(-y)})^T$。试把角度调到坐标轴上。反向也符合共线条件。`
    }
  }),
  trace:scene('改变非对角元素，哪些系数还保持不变',[range('左下角元素 a',-3,3,1),range('最后一个对角元 d',-2,4,3)],(a,b)=>{
    const A=[[1,2,0],[0,2,1],[a,0,b]],det=2*b+2*a
    return {
      board:<div className="live-pair"><Matrix data={A} name="A" row={2}/></div>,
      caption:r`$\operatorname{tr} A=${3+b}$，$\det A=${det}$`,
      note:r`按 $\det(\lambda I-A)$ 展开。二次项系数为 $-${3+b}$，常数项为 $${-det}$。改变 a 可改变行列式，却不能改变迹。`
    }
  }),
  'eigen-transform':scene('换一个多项式，特征值会合并吗',modes('作用于矩阵的函数',['原矩阵','平方','平方减一','求逆']),i=>{
    const y=[[2,-2,0],[4,4,0],[3,3,-1]][i]
    return i===3?{
      board:<Steps lines={[['已知谱','$2,-2,0$'],['检查可逆性',r`$\det A=2\cdot(-2)\cdot0=0$`]]}/>,
      caption:'有零特征值，逆矩阵不存在',
      note:'给每个特征值取倒数的前提是整个矩阵可逆。只处理前两个非零特征值不能得到原矩阵的逆。'
    }:{
      board:<Pair a={diag(2,-2,0)} b={diag(...y)} names={['A',['A','A^2','A^2-I'][i]]}/>,
      caption:'变换后特征值为 '+y.join('、'),
      note:i?'前两个原特征方向现在具有相同特征值，它们的任意非零线性组合都在新的同一特征子空间里。':'每个坐标轴是一条特征方向。改用偶函数，观察一对相反的特征值会发生什么。'
    }
  }),
  similarity:scene('同一个变换换一组基来写',range('换基参数 t',-3,3,1),a=>{
    const A=[[2,0],[0,1]],P=[[1,a],[0,1]],B=times(times([[1,-a],[0,1]],A),P)
    return {
      board:<Pair a={A} b={B} names={['A','P^{-1}AP']} colB={1}/>,
      caption:r`迹均为 3，行列式均为 2`,
      note:r`用 $P=${tex(P)}$ 换基。第二个新基 $(${a},1)^T$ 经 A 到 $(${2*a},1)^T$，换回新坐标为 $(${a},1)^T$，正好是右侧第二列。`
    }
  }),
  diagonalize:scene('两个重合的根，能找到两支向量吗',range('非对角元 a',-3,3,1),a=>{
    return {
      board:<Pair a={[[2,a],[0,2]]} b={[[0,a],[0,0]]} names={['A','A-2I']}/>,
      caption:r`特征值 2 的几何重数为 $${a?1:2}$`,
      note:a?'特征方程有二重根 2，但 $ay=0$ 强制第二分量为零，仅剩一个方向，不能对角化。':'此时对每个非零向量都有 $Av=2v$。取任意两支无关向量即可对角化。'
    }
  }),
  'eigen-power':scene('先拆向量，再让特征值取幂',[range('幂次 n',0,10,3),modes('初始向量',['(1, 0)','(1, 1)','(1, −1)'])],(n,i)=>{
    const a=[.5,1,0][i],b=[.5,0,1][i],x=a*2**n,y=b*(-1)**n
    return {
      board:<Table columns={['方向','原系数','倍率','新系数']} rows={[['(1, 1)',a,2**n,x],['(1, −1)',b,(-1)**n,y]]} em={3}/>,
      caption:r`$A^{${n}}v=(${f(x+y)},${f(x-y)})^T$`,
      note:r`两个特征方向的特征值分别为 2 和 $-1$。把两份新系数相加、相减，得到原坐标里的两个分量。`+(i===2?'这次只会反向，长度始终不变。':'其中第一份每次翻倍。')
    }
  }),
  spectral:scene('不同特征值的向量必须垂直吗',[range('第二支向量的横分量 t',-2,2,1,.1),modes('观察条件',['两个不同根','同一个重根'])],(t,i)=>{
    const p=plane(-2.35,2.35,-1.5,1.5,true)
    return {
      desc:'比较两个向量一零和 t 一。不同特征值时能否有非零内积，取决于矩阵的对称性。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-1,1]}>
        <Arrow a={p.at(0,0)} b={p.at(1,0)} color={blue}/>
        <Arrow a={p.at(0,0)} b={p.at(t,1)} color={gold}/>
        <Guideline pts={[p.at(t,0),p.at(t,1)]}/>
      </Chart>,
      caption:r`$u^Tv=${f(t)}$，${t?'两向量不垂直':'两向量垂直'}`,
      note:i?'取 $A=2I$，任意非零方向都对应同一特征值。即使 A 对称，同一特征子空间内也需自行正交化。':r`取 $A=${tex([[1,t],[0,2]])}$，两支向量分别对应 1 和 2。只有 $t=0$ 时本例的矩阵才对称，此时两向量正交。`
    }
  }),
} satisfies Collection
