import {scene,range,modes,seq,Label,green,gold,muted,r,blue,Arrow,Chart,plane,region,Table,par,f,Point,Stroke,type Collection} from '../model'

import {Pair} from '../matrix'
export const examples={
  'det-recursive':scene('从第一行拆出两块小行列式',[range('阶数 n',2,6,4),modes('展开哪一项',['第一项','第二项'],1)],(n,i)=>{
    const side=Math.min(40,152/n),base=(336-n*side)/2,h=(176-n*side)/2+4
    return {
      desc:'三对角行列式，主对角元素为二，两条副对角元素为负一。留下的同型子块用绿色表示。',
      plot:<>
        {seq(n).map(row=><g key={row}>{seq(n).map(col=>{
          const x=base+col*side,y=h+row*side,lit=row>i&&col>i,sel=row===0&&col===i||i===1&&row===1&&col===0
          return <g key={col}><rect x={x+1} y={y+1} width={side-2} height={side-2} rx={3} fill={sel?gold:lit?green:muted} opacity={sel?.28:lit?.16:.07}/>
            <text x={x+side/2} y={y+side/2+5} textAnchor="middle" fontSize={15} fill={sel?gold:lit?green:muted}>{row===col?'2':Math.abs(row-col)===1?'−1':'0'}</text>
          </g>
        })}</g>)}
        <path d={r`M${base-5} ${h}v${n*side}m${n*side+10} 0v${-n*side}`} stroke={muted} strokeWidth={1.5}/>
        <Label at={[168,191]} color={green}>{n-i-1===0?'只剩空行列式，约定为 1':'绿色子块为 '+(n-i-1)+' 阶'}</Label>
      </>,
      caption:r`$D_{${n}}=2\cdot ${n}-${n-1}=${n+1}$`,
      note:i?r`第二项符号为负。再按余子式第一列展开，两个 $-1$ 相乘，贡献 $-D_{${n-2}}=-${n-1}$。`:r`第一项的余子式仍是同样的三对角行列式，贡献 $2D_{${n-1}}=${2*n}$。从 $D_0=1$ 和 $D_1=2$ 可逐阶推出。`
    }
  }),
  'det-sign':scene('换一组列号，看符号怎样变',modes('列排列',['123','132','213','231','312','321']),i=>{
    const order=['123','132','213','231','312','321'][i].split('').map(Number),pairs:string[]=[]
    order.forEach((a,k)=>order.slice(k+1).forEach(b=>{if(a>b)pairs.push('('+a+','+b+')')}))
    const term=order.map((k,j)=>'a_{'+(j+1)+k+'}').join('')
    return {
      desc:'三行中各选一格，每列也只取一格。从上到下读出所选列号，逆序对个数决定正负号。',
      plot:<>
        {seq(9).map(k=>{
          const y=Math.floor(k/3),x=k%3,c=order[y]===x+1
          return <g key={k}>
            <rect x={84+x*56} y={23+y*54} width={52} height={50} rx={6} fill={c?green:muted} opacity={c?.32:.08}/>
            <Label at={[110+x*56,53+y*54]} color={c?green:muted}>a{y+1}{x+1}</Label>
          </g>
        })}
      </>,
      caption:r`该项为 $${pairs.length%2?'-':'+'}${term}$`,
      note:'逆序对有 '+pairs.length+' 个'+(pairs.length?'，分别为 '+pairs.join('、'):'')+'。'+(pairs.length%2?'奇数次相邻互换后排回自然顺序，取负号。':'逆序数为偶数，取正号。')
    }
  }),
  'det-row':scene('沿底边平移，面积会变吗',[range('行变换参数 k',-2,2,1,.25),modes('第二行的变化',['加 k 倍第一行','乘 k'])],(k,i)=>{
    const p=plane(-2.4,3.4,-2.4,2.4,true),v=i?[0,k]:[k,1]
    return {
      desc:'第一行固定为一零，第二行改变时追踪所张平行四边形的高度与有向面积。',
      plot:<Chart p={p} x={[-2,0,1,2,3]} y={[-2,-1,1,2]}>
        <path d={region([p.at(0,0),p.at(1,0),p.at(1+v[0],v[1]),p.at(v[0],v[1])])} fill={green} fillOpacity=".23" stroke={green}/>
        <Arrow a={p.at(0,0)} b={p.at(1,0)} color={blue}/>
        <Arrow a={p.at(0,0)} b={p.at(v[0],v[1])} color={gold}/>
      </Chart>,
      caption:r`$\begin{vmatrix}1&0\\${v[0]}&${v[1]}\end{vmatrix}=${v[1]}$`,
      note:i?'第二行整体缩放，行列式也乘 k。把 k 取为负数，面积的大小取绝对值，行列式保留方向。':'把第一行的倍数加到第二行，顶边平移，底和高都保持不动。'
    }
  }),
  'det-linear':scene('两列同时有和，拆开有几项',[range('第一列中 b 的系数',-2,2,1),range('第二列中 d 的系数',-2,2,1)],(u,v)=>{
    return {
      board:<Table columns={['取哪两列','行列式','乘系数后']} rows={[
        ['$a,c$',2,2],['$a,d$',1,v],['$b,c$',-1,-u],['$b,d$',-2,-2*u*v]
      ]}/>,
      caption:r`$\det(a+ub,c+vd)=${2+v-u-2*u*v}$`,
      note:r`用列向量 $a=(1,0)^T$，$b=(0,1)^T$，$c=(1,2)^T$，$d=(2,1)^T$。分别对两列使用线性，得到 $2+v-u-2uv$。只留两项会丢掉交叉选择。`
    }
  }),
  cofactor:scene('换行后，展开式等于几',[modes('拿哪一行的元素',['第一行','第二行','第三行'],1),range('第 2 行第 2 列',-2,4,3)],(i,x)=>{
    const A=[[1,2,0],[2,x,1],[0,1,2]],a=A[i],value=-4*a[0]+2*a[1]-a[2]
    return {
      board:<Pair a={A} b={[[-4,2,-1]]} names={['A','(A_{21},A_{22},A_{23})']} row={i} rowB={0} mark="·"/>,
      caption:r`$-4\cdot${a[0]}+2\cdot${par(a[1])}-${a[2]}=${value}$`,
      note:i===1?'按同一行展开，读数就是行列式。改变中间元素，只会改变原元素，第二行的代数余子式不变。':'不同的行相乘相加，等同于用所选行替换第二行再展开。有两行相同，结果为零。'
    }
  }),
  'det-product':scene('面积放大之后再翻面',[range('第二步的竖向倍率 k',-3,3,-3,.5),modes('观察哪一步',['单位方形','先乘 B','再乘 A'],2)],(k,i)=>{
    const p=plane(-.3,3,-3.3,3.3,true),x=i?2:1,y=i===2?k:1
    return {
      desc:'单位方形先在水平方向伸长两倍，再在竖直方向按系数 k 缩放，负数表示方向翻转。',
      plot:<Chart p={p} x={[0,1,2]} y={[-3,-2,-1,1,2,3]}>
        <path d={region([p.at(0,0),p.at(x,0),p.at(x,y),p.at(0,y)])} fill={green} fillOpacity=".22" stroke={green}/>
        <Arrow a={p.at(0,0)} b={p.at(x,0)} color={blue}/><Arrow a={p.at(0,0)} b={p.at(0,y)} color={gold}/>
      </Chart>,
      caption:r`当前有向面积 $${f(x*y)}$`,
      note:r`$B=\operatorname{diag}(2,1)$，$A=\operatorname{diag}(1,k)$。两个变换都做完，有向面积变成 $2k=${f(2*k)}$。`+(k===0?'第二步把区域压成线，乘积不可逆。':'把 k 换个符号，观察翻面后的区别。')
    }
  }),
  vandermonde:scene('把最后一列的基数移到前两列上',range('最后一列使用的 t',-2,3,1,.25),t=>{
    const p=plane(-2,3,-2.8,4.5),v=(x:number)=>(x+1)*(x-2)
    return {
      desc:'范德蒙德行列式的最后一个基数作为变量，除以前两列的差三后是一条抛物线。',
      point:p.readX,
      plot:<Chart p={p} x={[-2,-1,0,1,2,3]} y={[-2,2,4]} names={['t','D/3']}>
        <Stroke pts={p.graph(v)}/><Point xy={p.at(-1,0)} open/><Point xy={p.at(2,0)} open/>
        <Point xy={p.at(t,v(t))} color={gold}/>
      </Chart>,
      caption:r`$D=3(t+1)(t-2)=${f(3*v(t),4)}$`,
      note:r`三列用 $-1,2,t$ 的零次、一次和二次幂构成。`+(v(t)===0?'此时有两列相同，行列式为零。':'从零点读出两个一次因子，再看二次项系数为前两列基数之差 3。')
    }
  }),
} satisfies Collection
