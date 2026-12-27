import {scene,range,modes,f,r,plane,Chart,Stroke,Guideline,Point,blue,gold,Table,seq,type Collection} from '../model'

import {Bars,binomial} from '../probability'
export const examples={
  expectation:scene('灯会一起亮，期望还能相加吗',[range('单灯点亮概率 p',0,1,.4,.05),modes('三盏灯的关系',['独立开关','同一开关'])],(p,i)=>{
    const values=i?[1-p,0,0,p]:seq(4).map(k=>binomial(3,p,k))
    return {
      desc:'三盏灯用独立开关或同一开关控制，亮灯数量的概率分布不同，平均数量相同。',
      plot:<Bars values={values} cap={1}/>,
      caption:r`$EN=3p=${f(3*p)}$`,
      note:i?'同一个开关控制下，灯要么全灭，要么全亮。虽然三盏灯不再各自独立控制，平均亮灯数仍为三项概率之和。':'每盏灯记成一个取 0、1 的变量，亮灯数是它们的和。换成同一开关，比较图形与平均数。'
    }
  }),
  moments:scene('先平方再平均，和先平均再平方一样吗',range('X 取 1 的概率 p',0,1,.5,.05),p=>{
    const a=2*p-1
    return {
      board:<Table columns={['取值','概率','对 EX 贡献','对 E(X²) 贡献']} rows={[
        ['−1',f(1-p),f(p-1),f(1-p)],['1',f(p),f(p),f(p)],['合计',1,f(a),1]
      ]} active={2}/>,
      caption:r`$E(X^2)=1$，$(EX)^2=${f(a*a,4)}$`,
      note:r`两者相差 $${f(1-a*a,4)}$，正好是方差。`+(p===0||p===1?'此时只剩一个可能取值，所以两种顺序才给出相同结果。':'即使原值正负抵消，平方后每一项都贡献正数。')
    }
  }),
  'joint-moments':scene('保持边缘概率不动，重新分配联合概率',range('同号概率 a',0,1,.75,.05),a=>{
    const v=f(a/2,4),u=f((1-a)/2,4)
    return {
      board:<Table columns={['X / Y','−1','1','行和']} rows={[['−1',v,u,.5],['1',u,v,.5],['列和',.5,.5,1]]} em={3}/>,
      caption:r`$E(XY)=${f(a)}-${f(1-a)}=${f(2*a-1)}$`,
      note:'同号时乘积为 1，异号时为 −1。两个边缘都等概率取正负一，因此期望乘积恒为零。'+(a===.5?'此时四格各占 1/4，二者独立。':'调整同号概率，观察乘积的期望如何改变。')
    }
  }),
  variance:scene('平均数相同，能看出谁更分散吗',[range('每个点到均值的距离',0,10,1,.5),range('共同中心 μ',5,15,10)],(a,m)=>{
    const p=plane(-5,25,0,1.2),v=a===0?1:.5
    return {
      desc:'等概率的两个数在中心两侧移动。两条竖线的间距可变，虚线标出中心位置。',
      plot:<Chart p={p} x={[-5,0,5,10,15,20,25]} y={[.5,1]} names={['x','概率']}>
        <Guideline pts={[p.at(m,0),p.at(m,1.12)]} color={gold}/>
        <Stroke pts={[p.at(m-a,v),p.at(m+a,v)]} color={gold} dash/>
        {(a?[m-a,m+a]:[m]).map(x=><g key={x}><Stroke pts={[p.at(x,0),p.at(x,v)]} color={blue} width={5}/><Point xy={p.at(x,v)}/></g>)}
      </Chart>,
      caption:r`$EX=${m}$，$DX=${f(a*a)}$，$\sigma=${f(a)}$`,
      note:r`两个等权读数为 $${f(m-a)}$ 和 $${f(m+a)}$。离差互相抵消，平方后却都为 $${f(a*a)}$。平移共同中心，方差保持不变。`
    }
  }),
  covariance:scene('相加时，两个误差会放大还是抵消',[modes('配对方式',['Y = X','独立','Y = −X']),range('第二项前的系数 c',-2,2,1,.25)],(i,c)=>{
    const m=1-i,q=1+c*c+2*c*m
    return {
      board:<Table columns={['来源','计算式','贡献']} rows={[
        ['第一项','$D(X)$',1],['第二项','$c^2 D(Y)$',f(c*c)],['交叉项',r`$2c\,\mathrm{Cov}(X,Y)$`,f(2*c*m)]
      ]} active={2}/>,
      caption:r`$D(X+cY)=${f(q)}$`,
      note:r`$X,Y$ 各自等概率取正负一。当前协方差为 $${m}$。`+(q===0?'两份波动恰好抵消，组合恒为零。':'改变配对或系数的正负，留意交叉项对总方差的影响。')
    }
  }),
  correlation:scene('一眼看得出关系，相关系数也可能为零',[modes('Y 对 X 的依赖',['一次','反向一次','平方'],2),range('纵向比例 k',.5,4,2,.5)],(i,a)=>{
    const p=plane(-1,1,-4,4),v=(x:number)=>a*[x,-x,x*x][i],m=[1,-1,0][i]
    return {
      desc:'横向输入在负一到一均匀分布，纵向为它的确定函数。抛物线关系下相关系数为零。',
      plot:<Chart p={p} x={[-1,-.5,0,.5,1]} y={[-4,-2,2,4]}>
        <Stroke pts={p.graph(v)}/>{seq(17,-8).map(k=><Point key={k} xy={p.at(k/9,v(k/9))} r={3} color={gold}/>)}
      </Chart>,
      caption:r`$\mathrm{Cov}(X,Y)\approx${f(m*a/3,5)}$，$\rho=${m}$`,
      note:r`$X$ 在 $(-1,1)$ 均匀分布。`+(i===2?'平方是偶函数，乘上 X 后为奇函数，平均为零。知道 X 仍能确定 Y，因此两者不独立。':'只改变计量单位 k，协方差跟着缩放，完全线性相关的程度不变。')
    }
  }),
} satisfies Collection
