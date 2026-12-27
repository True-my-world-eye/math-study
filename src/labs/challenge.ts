import {prompts} from './prompts'
import {PI,tex as r} from './common'
import {numberValue} from '../core/numeric'
import {runModel,f,par} from './compute'
import {models} from './Calculator'
import {rectangleSum} from './Graphs'
import {normalRange} from './stat'
import {bisect,sampleData} from './numerics'

export type Check=[label:string,answer:number|string,options?:string[]]
export type Challenge={prompt:string,checks:Check[],why:string,formula?:string,params?:[string,number][]}
export function matches(given:string,answer:number|string){
  if(typeof answer==='string')return given.trim()===answer
  const value=numberValue(given)
  return value!==undefined&&Math.abs(answer-value)<=Math.max(1e-9,Math.abs(answer)*.0005)
}
export function keyOfQuestion(c:Challenge){
  return JSON.stringify([c.prompt,c.params,c.checks])
}
export function nextChallenge(id:string,old?:Challenge):Challenge{
  let result=challenge(id)
  for(let i=0;old&&keyOfQuestion(result)===keyOfQuestion(old)&&i<16;i++)result=challenge(id)
  return result
}
export function challenge(id:string,random=Math.random):Challenge{
  const pick=<T,>(...xs:T[])=>xs[Math.floor(random()*xs.length)]
  const int=(l=1,h=6)=>l+Math.floor(random()*(h-l+1))
  const a=int(1,5),b=int(1,4),c=int(1,3),d=int(2,6),u=int(-3,3),v=int(-3,3),s=pick(1,-1)
  const p=int(1,9)/10,q=int(1,9)/10
  const question=(prompt:string,checks:Check[],why:string):Challenge=>({prompt,checks,why})
  const model=models[id]
  function use(args:number[],indexes:number[],options:Record<number,string[]>={}):Challenge{
    const {values,why}=runModel(model,args.map(String))
    const checks=indexes.map((i):Check=>{
      const [label,ans]=values[i]
      const val=typeof ans==='string'&&/^-?\d+(\.\d+)?$/.test(ans)?+ans:ans
      if(typeof val==='string'&&!options[i]?.includes(val))throw Error(id+' 自测选项不全')
      return [label,val,options[i]]
    })
    return {prompt:prompts[id],formula:model.formula,params:model.fields.map(([label],i)=>[label,args[i]]),checks,why}
  }
  switch(id){
    case 'plane-local':{
      const ko=s*a
      return question('取 $f(x,y)=(x^2'+(ko<0?'-':'+')+Math.abs(ko)+'y^2)/2$，在点 $('+u+','+v+')$ 处求两个一阶偏导，并判断原点。',[['对 x 的偏导',u],['对 y 的偏导',ko*v],['原点的类型',ko<0?'鞍点':'严格极小点',['鞍点','严格极小点','严格极大点']]],
        '直接求导，$f_x=x$，$f_y='+ko+'y$。原点两个偏导都为零，二阶判别式为 $'+ko+'$，并且 $f_{xx}=1$。')
    }
    case 'volume-slice':{
      const vert=s===1
      return question('在三角形 $x\\ge0,y\\ge0,x+y\\le1$ 上，顶面为 $z=2-x-2y$，底面为 $z=0$。固定 $('+(vert?'x':'y')+'='+p+')$ 竖直切开。',[['底边长度',1-p],['截面积',vert?1-p:1.5*(1-p)**2]],
        '底边从零延伸到 $1-'+p+'$。'+(vert?'两端的高度相加为二，平均高度为一。':'两端的高度分别为 $2(1-'+p+')$ 和 $1-'+p+'$。')+'乘以平均高度就得到截面积。')
    }
    case 'density-slice':{
      const vert=s===1
      const total=vert?3*p*p:1.5*(1-p*p)
      const prob=vert?Math.min(1,q/p):Math.max(0,(q*q-p*p)/(1-p*p))
      return question('三角形 $0<y<x<1$ 内的联合密度为 $3x$，其余为零。给定 $'+(vert?'X':'Y')+'='+p+'$，另一变量不超过 $'+q+'$。',[['给定变量在该点的边缘密度',total],['对应的条件概率',prob]],
        vert?'固定横坐标，纵向长度与横坐标相等。密度不变，条件分布在 $(0,'+p+')$ 均匀。':'沿横向从 $'+p+'$ 到一积分得到边缘密度。若阈值未超过下限，概率为零。否则用 $3x$ 从下限积分到阈值，除以边缘密度。')
    }
    case 'planes':{
      const t=pick(-1,0,0,1,2),B=pick(0,u,v,1)
      return question('三个方程为 $x-y=0$、$y-z=0$、$x+ty-z=b$。取 $t='+t+',b='+B+'$，判断方程组的解。',[['系数矩阵的秩',t?3:2],['增广矩阵的秩',t||B?3:2],['解的个数',t?'唯一解':B?'无解':'无穷多解',['唯一解','无穷多解','无解']]],
        '前两式合成 $x=y=z$，记共同取值为 $s$。第三式化为 $ts=b$。系数不为零时唯一，系数为零则看右端能否相容。')
    }
    case 'quadric':{
      const h=int(-2,2),C=pick(-4,-1,0,1,2,3),H=C+h*h
      return question('给定 $x^2+y^2-z^2='+C+'$，用平面 $z='+h+'$ 截取。',[['曲面类型',C>0?'单叶双曲面':C<0?'双叶双曲面':'圆锥面',['单叶双曲面','双叶双曲面','圆锥面']],['截痕类型',H>0?'圆':H<0?'空集':'单点',['圆','空集','单点']]],
        '看原方程右端正负判断曲面类型。固定高度后有 $x^2+y^2='+H+'$，正数给圆，零给单点，负数时没有实数解。')
    }
    case 'solid':{
      const height=int(1,6),x=int(1,12)
      const R=Math.max(height,x-height),hole=Math.max(0,height-x)
      return question('把区域 $0\\le y\\le x\\le12$ 绕 $y='+height+'$ 旋转。求 $x='+x+'$ 处与转轴垂直的截面。',[['外半径 R',R],['内半径 r',hole],['截面积除以 π',R*R-hole*hole]],
        '从区间 $[0,'+x+']$ 挑距转轴最远和最近的点，得到 $R='+R+'$，$r='+hole+'$，故 $A/\\pi=R^2-r^2='+(R*R-hole*hole)+'$。转轴在线段上时，内半径为零。')
    }
    case 'tangent':{
      const h=s*p
      return question('在 $y=x^2$ 上取横坐标为 '+a+' 与 '+f(a+h)+' 的两点。求割线斜率和第一点的切线斜率。',[['割线斜率',2*a+h],['切线斜率',2*a]],
        r`两点横坐标记为 $a,b$，割线斜率为 $(b^2-a^2)/(b-a)=a+b$，第一点切线斜率为 $2a$。`)
    }
    case 'riemann':{
      const n=int(2,10)
      return question('将 $[0,3]$ 等分为 '+n+' 段，用右端点矩形近似 $x^2$ 曲线下的面积。',[['矩形总面积',rectangleSum(n)],['多算的面积',rectangleSum(n)-9]],
        r`每个矩形的宽度为 $3/n$，高度为 $(3k/n)^2$。利用平方和公式相加得到 $9+27/(2n)+9/(2n^2)$，精确值为 9。`)
    }
    case 'linear':{
      const D=a*v-b*u
      return question('线性变换把两个标准基向量依次映到 $('+a+','+u+')$、$('+b+','+v+')$。',[['行列式',D],['单位正方形变换后的面积',Math.abs(D)]],
        '按列组成矩阵，主对角线乘积减去副对角线乘积，得到 '+f(a*v)+' − '+par(b*u)+'。面积取其绝对值。')
    }
    case 'approach':
      return question('求 $x'+r`\to0$ 时 $[`+a+'x-'+r`\sin(`+a+'x)]/x^3$ 的极限。',[['极限',a**3/6]],r`利用 $t-\sin t\sim t^3/6$，代入 $t=`+a+'x$。相减后最先保留下来的是三次项。')
    case 'series-plot':
      return question('求 $e^{'+a+'x}$ 在原点的泰勒展开中，下列两项的系数。',[['x² 的系数',a*a/2],['x³ 的系数',a**3/6]],r`在 $e^t=1+t+t^2/2!+t^3/3!+o(t^3)$ 中将 $t$ 换为 `+'$'+a+'x$。')
    case 'mean':{
      const left=u,right=u+a
      return question('对 $f(x)=x^2$ 在 $['+left+','+right+']$ 上应用拉格朗日中值定理。',[['弦斜率',left+right],['中值点 ξ',(left+right)/2]],
        '弦斜率等于两个端点之和。令 $2'+r`\xi$ 等于这个数，恰好得到中点。`)
    }
    case 'order':
      return question('取第一象限中 $y=x^2$ 与 $y=x$ 围出的区域。分别求 $x='+p+'$ 处的竖切长度和 $y='+q+'$ 处的横切长度。',[['竖切',p-p*p],['横切',Math.sqrt(q)-q]],
        r`竖切用 $x-x^2$，横切用 $\sqrt y-y$。每次都用上限减下限。`)
    case 'polar':{
      const deg=pick(30,45,60,90),theta=PI*deg/180
      return question('扇环内半径为 '+a+'，外半径为 '+(a+b)+'，圆心角为 '+deg+'°。',[['圆心角（弧度）',theta],['扇环面积',theta*b*(2*a+b)/2]],
        r`先乘 $\pi/180$ 将度换成弧度。再把两个扇形的面积相减，得到 $\theta(R^2-r^2)/2$。`)
    }
    case 'multi-limit':{
      const k=s*a
      return question('令 $f(x,y)=xy/(x^2+y^2)$。从以下两条直线趋近原点。',[['沿 y = '+k+'x',k/(1+k*k)],['沿 x 轴',0]],
        r`代入 $y=kx$，把 $x^2$ 约掉，得到 $k/(1+k^2)$。这两条路径给出不同结果，可以否定二元极限。`)
    }
    case 'slope':
      return question('从 $x=0$、$y='+a+r`$ 出发，用步长 $h=`+p+r`$ 对 $y'=x-y$ 作两步显式欧拉迭代。`,[['第一步 y₁',a*(1-p)],['第二步 y₂',a*(1-p)**2+p*p]],
        r`每一步把前一点的导数乘以 h 再加回旧值，即 $y_{j+1}=(1-h)y_j+hx_j$。第一步用 $x_0=0$，第二步用 $x_1=h$。`)
    case 'sums':{
      const z=pick(-.75,-.5,-.25,.25,.5,.75)
      return question('一个等比级数首项为 '+a+'，公比是 '+z+'。',[['前三项和',a*(1+z+z*z)],['无穷和',a/(1-z)]],r`前三项和是 $a(1+q+q^2)$。由于 $|q|<1$，无穷和等于 $a/(1-q)$。`)
    }
    case 'projection':{
      const k=(a+s*b)/2
      return question('把 $v=('+a+','+b+')$ 投影到 $u=(1,'+s+')$ 所在的直线上。',[['投影横坐标',k],['投影纵坐标',s*k]],
        r`把内积 $v\cdot u$ 除以 $u\cdot u=2$，得到系数 `+f(k)+'，再乘 u。投影向量可以指向 u 的反方向。')
    }
    case 'quad':{
      const h=pick(-1,0,1)*a
      return question('在主轴坐标中，$Q=x^2+('+h+')y^2$，取 $(x,y)=('+b+','+d+')$。',[['二次型取值',b*b+h*d*d],['负惯性指数',Number(h<0)]],
        '代入坐标即可求值。平方项系数已经是对角元，数其中负数的个数即可。')
    }
    case 'normal':{
      const k=pick(1,2,3),mu=u
      return question('正态变量 X 的均值为 '+mu+'、标准差为 '+b+'。取区间 $['+(mu-b*k)+','+(mu+b*k)+']$，求标准化后的右端点和区间概率。已知 Φ(1) ≈ 0.84134，Φ(2) ≈ 0.97725，Φ(3) ≈ 0.99865。',
        [['标准化右端点',k],['区间概率',normalRange(-k,k)]],r`两端先减均值再除以标准差。标准化区间关于 0 对称，故概率是 $2\Phi(k)-1$。`)
    }
    case 'convolution':{
      const z=pick(p,b+p)
      const t=Math.min(1,z)-Math.max(0,z-b)
      return question('独立的 $X'+r`\sim U(0,1)$ 与 $Y\sim U(0,`+b+')$ 相加，考察 $s='+f(z)+'$。',[['支撑区间交叠长度',t],['和在 s 处的密度',t/b]],
        '求 $(0,1)$ 与 $(s-'+b+',s)$ 交集的长度，再将它除以 '+b+'。')
    }
    case 'supply':{
      const l=2*a*b+c
      return question('逆需求为 $p='+l+'-'+b+'q$，成本为 $C='+d+'+'+c+'q$，在产量与单价均非负时最大化利润。',[['最优产量',a],['最大利润',a*a*b-d]],'先把价格乘产量，减成本。利润是开口向下的抛物线，在边际收益等于边际成本时最大。')
    }
    case 'slice':{
      const z=a*s,R=a+b
      return question('球心在原点，半径为 '+R+'。用平面 $z='+z+'$ 切球。',[['截面半径',Math.sqrt(R*R-z*z)],['截面面积',PI*(R*R-z*z)]],r`由 $x^2+y^2=R^2-z^2$ 得到截面半径的平方。半径平方乘 $\pi$ 即面积。`)
    }
    case 'fourier':
      return question('幅值为 ±1 的奇方波，周期为 $2'+r`\pi$，在 $(0,\pi)$ 上为 1。取前 `+d+' 个非零谐波。',[['最高谐波次数',2*d-1],['该正弦项系数',4/((2*d-1)*PI)]],r`只保留奇数次，故第 m 项的次数为 $2m-1$，系数为 $4/[\pi(2m-1)]$。`)
    case 'bayes':{
      const total=p*.9+(1-p)*q
      return question('某批零件缺陷率为 '+p+'。有缺陷时报警概率 0.9，合格时误报概率 '+q+'。',[['报警概率',total],['报警后有缺陷的概率',p*.9/total]],'先把正确报警和误报的联合概率相加。再用正确报警的概率除以报警概率。')
    }
    case 'matrix':
      return question('方程组为 $x+y='+f(a+u)+'$，$2x+3y='+f(2*a+3*u)+'$。',[['x',a],['y',u]],'用第二行减去第一行的两倍得到 y，再代回第一行求 x。')
    case 'product':
      return question('矩阵 A 的第一行是 $('+u+','+b+')$，B 的第二列为 $('+a+','+v+')^T$。',[['AB 的第 1 行第 2 列',u*a+b*v]],'行与列对应元素相乘后求和。代入得到 '+par(u)+' × '+a+' + '+b+' × '+par(v)+'。')
    case 'integral':
      return question('求 $'+r`\int_0^{`+b+'} ('+a+'x^2+'+c+r`)\,dx$。`,[['定积分',a*b**3/3+c*b]],'先对两项积分，得到 $'+a+'x^3/3+'+c+'x$。上限代入的值减下限代入的值。')
    case 'function':
      return question('设 $f(x)='+a+'x^2+'+b+'x$，取 $x='+u+'$。',[['函数值',a*u*u+b*u],['一阶导数值',2*a*u+b]],'逐项求导，得 $f\'(x)='+2*a+'x+'+b+'$。在函数和导函数中分别代入给定横坐标。')
    case 'limit':
      return question('考察 $x'+r`\to0$ 时的 $`+a+r`\frac{|x|}x+`+b+'$。',[['左极限',b-a],['右极限',b+a]],'负半轴上 $|x|/x=-1$，正半轴上为 1，两侧分别计算。')
    case 'bisection':{
      const k=pick(2,3,5,6,7,8),n=int(2,4)
      const result=bisect(x=>x*x-k,0,4,n)
      return question('在 $[0,4]$ 上用二分法解 $x^2='+k+'$。完成 '+n+' 次区间折半后，求剩余区间的长度和中点。',[['区间长度',result.width],['新中点',result.x]],'每次保留函数值变号的一半。剩余区间长度为 $4/2^{'+n+'}$。最后再取一次保留区间的两端平均值。')
    }
    case 'scalar':
      return question('计算 $('+a+'^2+'+b+'^2)/'+d+'$。',[['结果',(a*a+b*b)/d]],'先算括号里两个平方的和，再整体除以 '+d+'。')
    case 'data':{
      const seq=[a,b,c,d,u],t=sampleData(seq.join(','))
      return question('样本为 '+seq.join('，')+'。样本方差用 n−1 作分母。',[['均值',t.mean],['样本方差',t.variance]],'均值为 '+f(t.mean)+'。离均差平方和为 '+f(t.m2)+'，再除以 4。')
    }
    case 'fixed':case 'difference':return use([a,s*.5,c,d],[0,1])
    case 'diff':return use([d,b,p],[1,2])
    case 'curve':return use([a*s,2*u,b,v],[0,1])
    case 'stationary':return use([s,0,3*u,v],[0])
    case 'box':return use([a*6,b*6],[0,2])
    case 'parts':return use([int(0,6)],[0])
    case 'powers':{
      const k=pick(.25,.5,1,2,3,4)
      return question('设 $p='+k+r`$，判断 $x^{-p}$ 在两个区间上的反常积分。`,
        [['0 到 1',k<1?'收敛':'发散',['收敛','发散']],['1 到正无穷',k>1?'收敛':'发散',['收敛','发散']]],
        '在零点附近要求 p 小于 1，在无穷远处要求 p 大于 1。等号情形两者都发散。')
    }
    case 'washer':return use([b/2,b/2+c],[0,1])
    case 'length':return use([a,30*c-30,30*d+30*c<=210?30*d+30*c-30:180],[0,2])
    case 'spring':return use([20*a,s*.1*b,.1*d],[0,2])
    case 'ode':return use([2*u,d,b,a],[0,2,3])
    case 'hessian':{
      const D=a*b-u*u
      const base=use([a,u,b,c,d],[D?1:0])
      base.checks.push(['按二阶判别式',D===0?'无法判定':D<0?'鞍点':'严格极小',['严格极大','严格极小','鞍点','无法判定']])
      return base
    }
    case 'ellipse':return use([a,b,s*c,d],[0,2])
    case 'triangle':return use([0,0,a,0,0,b,u,c,v],[1,3])
    case 'radius':return use([u,a,pick(0,.5,1,2)],[2,3],{2:['绝对收敛','条件收敛','发散'],3:['绝对收敛','条件收敛','发散']})
    case 'plane':return use([a,0,0,0,b,0,0,0,c,0,0,0],[3])
    case 'green':return use([u,a,v,b,d,c,s],[0,2])
    case 'gauss':return use([a,b,u,c,s],[0,2])
    case 'demand':return use([b*(a+d),b,a],[0,1,3])
    case 'det3':return use([a,b,c,d,u,s,v,-1,a],[0,2])
    case 'vandermonde':return use([0,a,a+b,-c],[0])
    case 'det-factor':return use([d,s*c,b,a,s*2],[1,2])
    case 'adj':return use([a+2,a+2-int(0,2)],[0])
    case 'power':return use([1,s*b,0,1,d],[1])
    case 'nullity':{
      const k=int(0,a),m=a+1,n=a+int(0,2)
      return use([m,n,k,k+pick(0,1)],[0,1],{0:['唯一解','无穷多解','无解']})
    }
    case 'cramer':return use([1,a,1,a+1,b+a*u,b+(a+1)*u],[0,1,2])
    case 'eigen':return use([a,u,v,b],[0,1,3],{3:['可以','不可以']})
    case 'trace':return use([a,u,v,1,b,c],[1,2])
    case 'sylvester':return use([a,u,0,b,v,d],[1,2,3],{3:['正定','半正定','不定','负定','半负定']})
    case 'square':return use([a,u,s*b],[0,1,2])
    case 'basis':return question('用 $u_1=(1,0),u_2=('+a+',1)$ 作为新基。向量的旧坐标为 $('+u+','+b+')$。',[['新坐标第一分量',u-a*b],['新坐标第二分量',b]],'将新基向量作为列，求解上三角方程。第二个分量等于 '+b+'，代回求第一个分量。')
    case 'choose':return use([a+5,c],[0,1,2])
    case 'event':return use([p,q,+(p*q).toFixed(2)],[0,2,4])
    case 'binomial':return use([a+2,p,c],[0,3,4])
    case 'hyper':return use([a+8,b+2,3,c],[1,2])
    case 'wait':return use([p,d],[0,3])
    case 'poisson':return use([a,b/2,c],[0,3])
    case 'exp':return use([b/2,a,c],[2,3])
    case 'joint':return use([a,b,c,d],[0,2,4])
    case 'cov':return use([a,b,p*s,1,s*d],[0,2])
    case 'markov':return use([a,25*b,c,.1],[1,3])
    case 'clt':{
      const k=pick(1,2)
      return use([u,a*d,d*d,u-k*a,u+k*a],[0,2])
    }
    case 'laplace':return use([d+2,p,c,c],[0])
    case 'df':return use([d+2,a+4],[0,1,3])
    case 'mle':return use([d,a,a+Math.min(a,c/2)],[0,1,2])
    case 'ci':return use([d*d,a+6,b,.95],[0,1])
    case 'ztest':return use([d*d,a+b*u,b,a,.05],[0,3],{3:['拒绝 H₀','不拒绝 H₀']})
    case 'variance-ci':return use([d+1,b,c,.05],[0,3])
    default:throw Error('暂无此工具的自测')
  }
}
