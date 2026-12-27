import {scene,range,f,r,sign,Steps,plane,Chart,angle,pi,trace,Arrow,green,blue,gold,muted,Point,Label,Stroke,type Collection} from '../model'

import {Matrix,Pair,diag,times,columns} from '../matrix'
export const examples={
  'quadratic-matrix':scene('交叉项的系数为什么要对半分',range('交叉项系数 k',-5,5,4),k=>{
    return {
      board:<div className="live-pair"><Matrix data={[[2,k/2],[k/2,3]]} name="A" row={0} col={1}/></div>,
      caption:r`$2x^2${k===0?'':sign(k)+'xy'}+3y^2$`,
      note:r`右上角和左下角各贡献 $${f(k/2)}xy$。两份加好才得到系数 $${k}$。平方项各自只有一个来源，直接写在对角线上。`
    }
  }),
  congruence:scene('合同变换保留的是哪几个数',range('第一坐标缩放倍数 k',-3,3,2,.5),k=>{
    return {
      board:<Pair a={diag(1,-1)} b={diag(k*k,-1)} names={['A','C^TAC']}/>,
      caption:k?'正负惯性指数仍各为 1':'C 不可逆，不能据此判断合同',
      note:r`设 $C=\operatorname{diag}(k,1)$，代换为 $x_1=ky_1,x_2=y_2$。`+(k===0?'此时第一坐标的信息丢失，秩也改变。':Math.abs(k)===1?'此时 C 还是正交矩阵，特征值也保留。':'平方系数变为 '+f(k*k)+'，因此合同未必保持特征值。')
    }
  }),
  'complete-square':scene('配方时，补进去的平方该怎样还',[range('交叉项写作 2bxy，调节 b',-3,3,2,.5),range('y² 的系数 c',-2,6,3,.5)],(b,c)=>{
    const m=c-b*b
    return {
      board:<Steps lines={[
        ['原式',r`$x^2${sign(2*b)}xy${sign(c)}y^2$`],
        ['补一个平方',r`$(x${sign(b)}y)^2-${f(b*b)}y^2${sign(c)}y^2$`],
        ['合并',r`$(x${sign(b)}y)^2${sign(m)}y^2$`]
      ]} active={1}/>,
      caption:m>0?'两项同为正号，正定':m===0?'只剩一个平方，半正定':'有正有负，不定',
      note:r`令 $u=x+by,v=y$，这组换元始终可逆。剩下的系数是 $c-b^2=${f(m)}$。可固定 b，改变 c 看它经过零时发生什么。`
    }
  }),
  'orth-form':scene('旋转坐标轴，什么时候交叉项消失',range('新坐标轴转过的角度',0,180,25,1,x=>x+'°'),a=>{
    const p=plane(-1.65,1.65,-1.65,1.65,true),t=angle(a),c=Math.cos(t),s=Math.sin(t),u=Math.sin(2*t),b=Math.cos(2*t)
    return {
      desc:'二次型二倍 x 平方加二倍 xy 加二倍 y 平方的等值椭圆。旋转正交基使轴与椭圆主轴重合。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <Stroke pts={trace(160,k=>{
          const x=Math.cos(2*pi*k)/Math.sqrt(3),y=Math.sin(2*pi*k)
          return p.at(x-y,x+y)
        })}/>
        <Arrow a={p.at(0,0)} b={p.at(1.45*c,1.45*s)} color={gold}/>
        <Arrow a={p.at(0,0)} b={p.at(-1.45*s,1.45*c)} color={blue}/>
      </Chart>,
      caption:r`新交叉项系数约 $${f(2*b,5)}$`,
      note:r`原矩阵 $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$。新对角元约为 $${f(2+u)}$ 和 $${f(2-u)}$。`+(a%90===45?'此时新坐标轴正好是特征方向，得到标准形。':'试把角度调到 45° 或 135°。')
    }
  }),
  'quadratic-extrema':scene('把单位长度分给两个特征方向',range('与第一特征方向的夹角',0,180,35,1,v=>v+'°'),a=>{
    const t=angle(a),u=Math.cos(t)**2,v=1-u
    return {
      desc:'把总长度为一的横条按两坐标的平方拆成两段。下方标出加权和在两个特征值之间的位置。',
      plot:<>
        <Label at={[168,28]}>两个权重的和始终为 1</Label>
        <rect x={38} y={49} width={260*u} height={28} fill={green} rx={2}/>
        <rect x={38+260*u} y={49} width={260*v} height={28} fill={blue} rx={2}/>
        <Label at={[85,103]} color={green}>cos² θ ≈ {f(u,3)}</Label>
        <Label at={[247,103]} color={blue}>sin² θ ≈ {f(v,3)}</Label>
        <Stroke pts={[[38,147],[298,147]]} color={muted}/>
        <Point xy={[38+260*v,147]} color={gold} r={6}/>
        <Label at={[38,172]}>−2</Label><Label at={[298,172]}>4</Label>
      </>,
      caption:r`$-2\cos^2\theta+4\sin^2\theta\approx ${f(-2*u+4*v,5)}$`,
      note:'在单位圆上，二次型值是特征值 −2 和 4 的加权平均。把权重全部交给其中一边才能达到对应端点。'
    }
  }),
  positive:scene('沿坐标轴都为正，斜方向会怎样',[range('交叉项系数的一半 b',-2,2,1.5,.1),range('方向角 θ',0,180,135,1,v=>v+'°')],(b,a)=>{
    const p=plane(0,180,-1.3,3.3),v=(t:number)=>1+b*Math.sin(2*angle(t))
    return {
      desc:'二次型在单位圆各方向的值，允许改变交叉项。图像低于横轴就找到了负值。',
      plot:<Chart p={p} x={[0,45,90,135,180]} y={[-1,1,2,3]} names={['°','二次型']}>
        <Stroke pts={p.graph(v)}/><Point xy={p.at(a,v(a))} color={gold} r={5}/>
      </Chart>,
      caption:r`当前值约 $${f(v(a),4)}$，最小值 $${f(1-Math.abs(b))}$`,
      note:r`对 $x^2+2bxy+y^2$，二阶顺序主子式 $1-b^2=${f(1-b*b)}$。`+(Math.abs(b)<1?'两个顺序主子式均正，故正定。':Math.abs(b)===1?'最小值恰好为零，非零方向上也可取零。':'斜方向上存在负值，而坐标轴上为正，不定。')
    }
  }),
  gram:scene('平方和何时也会把非零向量变成零',[range('第二列的末分量 a',-2,2,0,.5),range('试向量的第一分量 t',-3,1,-1,.25)],(a,t)=>{
    const A=[[1,1],[1,1],[0,a]],B=times(columns(A),A)
    return {
      board:<Pair a={A} b={B} names={['A','A^TA']}/>,
      caption:r`$\|A(t,1)^T\|^2=${f(2*(t+1)**2+a*a,5)}$`,
      note:r`由 $2(t+1)^2+a^2$ 看出，`+(a?'当前没有这样的零方向。两列独立，所以 Gram 矩阵正定。':'两列相同，令 $t=-1$ 会得到零。Gram 矩阵半正定但不正定。')
    }
  }),
} satisfies Collection
