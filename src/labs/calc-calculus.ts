import {PI,ensure,list,tex as r} from './common'
import {count,discriminant,f,positive,sequence,sign,vector,zeros,type Model} from './compute'

export const analysis:Record<string,Model>={
  fixed:sequence(false),difference:sequence(true),
  diff:{
    formula:r`y=x^n,\quad dy=nx^{n-1}h,\quad\Delta y=(x+h)^n-x^n`,
    task:'把自变量的变化量缩小十倍，比较微分、实际增量和误差。',
    fields:[count('幂次 n',3,12,1),['起点 x',2,-30,30],['增量 h',.1,-30,30]],
    choices:[['线性函数',[1,2,.1]],['缩小增量',[3,2,.01]],['导数为零',[2,0,.1]]],
    solve:(n,x,h)=>{
      const k=n*x**(n-1),dy=k*h
      let sum=0,term=1
      for(let j=1;j<=n;j++){term*=h*(n-j+1)/j;sum+=term*x**(n-j)}
      const err=sum-dy
      return {values:[['导数',k],['微分 dy',dy],['实际增量 Δy',sum],['绝对误差',Math.abs(err)]],
        why:'起点处切线斜率为 '+f(k)+'，与自变量增量 '+f(h)+' 相乘得到 '+f(dy)+'。实际增量还要计入高阶项。'+
          (n===1?'一次函数本身就是它的切线。':x===0?'此处导数为零，继续看更高次幂。':'用二项式展开，余下的项都含有 h 的二次或更高次幂。')}
    }
  },
  curve:{
    formula:r`y=ax^2+bx+c,\quad \kappa=\frac{|y''|}{(1+y'^2)^{3/2}},\quad R=\frac1\kappa`,
    task:'选定抛物线和横坐标，计算曲率圆的圆心。改变开口方向，注意圆心在哪一侧。',
    fields:[['二次项 a',1],['一次项 b',0],['常数 c',0],['横坐标 x',1]],
    choices:[['顶点',[1,0,0,0]],['开口向下',[-.5,1,2,1]],['退化成直线',[0,2,1,1]]],
    solve:(a,b,c,x)=>{
      const d=2*a*x+b,z=2*a,y=(a*x+b)*x+c
      if(z===0)return {values:[['曲率',0],['曲率半径','无穷大'],['曲率中心','无有限圆心']],why:'二阶导数恒为 0，曲线退化为直线。'}
      const k=Math.abs(z)/(1+d*d)**1.5,t=(1+d*d)/z
      return {values:[['曲率',k],['曲率半径',1/k],['曲率中心',vector(x-d*t,y+t)],['切线斜率',d]],
        why:'在点 '+vector(x,y)+'，一阶导数为 '+f(d)+'，二阶导数为 '+f(z)+r`。曲率取绝对值，圆心方向却要保留二阶导数的符号。沿法向量 $(-y',1)$ 走到
$$\left(x-y'\frac{1+y'^2}{y''},\,y+\frac{1+y'^2}{y''}\right).$$`}
    }
  },
  stationary:{
    formula:r`f(x)=ax^3+bx^2+cx+d,\quad f'(x)=3ax^2+2bx+c`,
    task:'先看导函数的判别式，再由导数的变号或二阶导数来区分极值和水平拐点。',
    fields:[['三次项 a',1],['二次项 b',0],['一次项 c',-3],['常数 d',1]],
    choices:[['水平拐点',[1,-3,3,0]],['没有驻点',[1,0,1,0]],['负首项',[-1,0,3,-2]]],
    solve:(a,b,c,d)=>{
      ensure(a!==0,'三次项系数 a 不能是 0。')
      const fn=(x:number)=>((a*x+b)*x+c)*x+d
      const roots=zeros(3*a,2*b,c),mid=-b/(3*a)
      const kind=(x:number)=>6*a*x+2*b>0?'极小点':'极大点'
      return {values:[['驻点数',roots.length],['拐点',vector(mid,fn(mid))],
        ...roots.map((x):[string,string]=>[roots.length===1?'水平拐点':kind(x),vector(x,fn(x))])],
        why:'导函数判别式为 '+f(4*b*b-12*a*c)+'。'+(roots.length===2?'两个根都使导数变号。代入二阶导数，正值对应极小点，负值对应极大点。':roots.length===1?'唯一驻点是导函数的二重根，左右导数同号，只是水平拐点。':'导函数在实轴上没有零点，原函数严格单调。')+'三次函数在整个实轴上没有最大值和最小值。'}
    }
  },
  box:{
    formula:r`V=x(L-2x)(W-2x),\quad 0\le x\le\frac{\min(L,W)}{2}`,
    task:'一张长方形纸的四角各剪去边长 x 的正方形，折成无盖盒。所有长度使用相同单位。',
    fields:[positive('纸长 L',30),positive('纸宽 W',18)],
    choices:[['正方形',[24,24]],['长条形',[60,10]]],
    solve:(a,b)=>{
      const x=a*b/(2*(a+b+Math.sqrt(a*a-a*b+b*b)))
      return {values:[['最优剪角边长',x],['底面长宽',vector(a-2*x,b-2*x)],['最大体积',x*(a-2*x)*(b-2*x)]],
        why:r`令 $V'=12x^2-4(L+W)x+LW=0$。取可行范围内的较小根
$$x=\frac{L+W-\sqrt{L^2-LW+W^2}}6.$$
两个端点对应的盒子体积都为零，内部候选点的体积为正，所以它给出最大值。`}
    }
  },
  parts:{
    formula:r`I_n=\int_0^1 x^ne^x\,dx,\quad I_n=e-nI_{n-1},\quad I_0=e-1`,
    task:'用分部积分建立递推式。高阶时比较直接向前递推和稳定求和的结果。',
    fields:[count('整数 n',4,24)],choices:[['起点',[0]],['二阶',[2]],['舍入误差放大',[20]]],
    solve:n=>{
      let naive=Math.E-1
      const rows=list(n+1).map(j=>{
        if(j)naive=Math.E-j*naive
        let sum=0,term=1
        for(let k=0;k<=36;k++){if(k)term/=k;sum+=term/(j+k+1)}
        return [j,naive,sum]
      })
      return {values:[['积分 Iₙ',rows[n][2]],['范围上界',Math.E/(n+1)]],
        why:r`取 $u=x^n$，$dv=e^x dx$。当 $n>0$ 时，上端贡献 $e$，下端为 0，余项是 $-nI_{n-1}$。递推式本身精确，浮点误差却会反复放大。表中第三列把 $e^x$ 展成幂级数后逐项积分，得到下面的式子。
$$I_n=\sum_{k=0}^{\infty}\frac1{k!(n+k+1)}.$$`,
        table:{head:['阶数','向前递推（浮点）','正项求和'],rows},
        note:n>=12?'高阶时以正项和核对。即使数表出现负值，原积分始终为正。':undefined}
    }
  },
  powers:{
    formula:r`\int_0^1x^{-p}\,dx,\quad \int_1^\infty x^{-p}\,dx`,
    task:'同一个幂次，积分区间两端的收敛条件正好相反。试取临界值 1。',
    fields:[['指数 p',2]],choices:[['临界点',[1]],['根式奇性',[.5]],['负指数',[-2]]],
    solve:p=>({values:[['0 到 1',p<1?1/(1-p):'发散'],['1 到无穷',p>1?1/(p-1):'发散'],['0 到无穷','发散']],
      why:p===1?r`原函数是 $\ln x$，在 $0^+$ 和正无穷处都没有有限极限。`:
        r`原函数为 $x^{1-p}/(1-p)$。当前 $1-p=$ `+f(1-p)+'，所以'+(p<1?'幂函数在零点趋于 0，在无穷远处无界。':'幂函数在零点无界，在无穷远处趋于 0。')+'积分有两个瑕点时须分别判断，两部分都收敛才可以相加。'})
  },
  washer:{
    formula:r`y=x^p,\quad y=x^q,\quad 0\le x\le1,\quad p<q`,
    task:'两条幂曲线围成的区域绕 x 轴或 y 轴旋转。比较圆环截面和圆柱壳两种方法。',
    fields:[positive('较小幂次 p',1,50),positive('较大幂次 q',2,50)],
    choices:[['平方根与直线',[.5,1]],['平方与立方',[2,3]]],
    solve:(p,q)=>{
      ensure(p<q,'请让 p 小于 q。在 0 与 1 之间，幂次越小，曲线越高。')
      const x=2*PI*(q-p)/((2*p+1)*(2*q+1)),y=2*PI*(q-p)/((p+2)*(q+2))
      return {values:[['绕 x 轴体积',x],['绕 y 轴体积',y],['平面面积',(q-p)/((p+1)*(q+1))]],
        why:r`绕 x 轴，截面是外半径 $x^p$、内半径 $x^q$ 的圆环。绕 y 轴，用半径为 $x$、高为 $x^p-x^q$ 的圆柱壳。
$$V_x=\pi\left(\frac1{2p+1}-\frac1{2q+1}\right),\quad V_y=2\pi\left(\frac1{p+2}-\frac1{q+2}\right)$$`}
    }
  },
  length:{
    formula:r`x=R\cos t,\quad y=R\sin t,\quad 0\le\alpha\le t\le\beta\le\pi`,
    task:'取上半圆的一段弧绕 x 轴旋转，得到一条球带。角度输入使用度，运算使用弧度。',
    fields:[positive('半径 R',3),['起始角 α（度）',30,0,180],['终止角 β（度）',100,0,180]],
    choices:[['整个球面',[2,0,180]],['半球面',[2,0,90]]],
    solve:(a,l,h)=>{
      ensure(l<h,'终止角需要大于起始角。')
      const rad=PI/180,H=2*a*Math.sin((l+h)*rad/2)*Math.sin((h-l)*rad/2)
      return {values:[['圆弧长度',a*(h-l)*rad],['球带高度',H],['旋转曲面面积',2*PI*a*H]],
        why:r`由参数方程得到 $ds=R\,dt$。绕 x 轴旋转时半径为 $y=R\sin t$。
$$S=\int_\alpha^\beta2\pi y\,ds=2\pi R^2(\cos\alpha-\cos\beta)$$
面积只计旋转形成的曲面，不包含端面的圆盘。`}
    }
  },
  spring:{
    formula:r`F=-kx,\quad W_{\rm 弹}=\int_a^b -kx\,dx,\quad U=\frac12kx^2`,
    task:'位移从原长位置起算，压缩取负。考察弹簧力做功和准静态拉伸时外力做功的符号。',
    fields:[positive('劲度系数 k（N/m）',200,1e6),['初始位移 a（m）',.1],['终点位移 b（m）',.3]],
    choices:[['恢复原长',[100,.2,0]],['等距压缩到伸长',[200,-.1,.1]]],
    solve:(k,a,b)=>{
      const w=.5*k*(b-a)*(b+a)
      return {values:[['弹簧力做功（J）',-w],['准静态外力做功（J）',w],['势能增加量（J）',w]],
        why:r`弹簧力与位移反向。外力在准静态且无耗散的条件下与弹簧力平衡，积分得到 $\Delta U=\frac12 k(b^2-a^2)$。初始势能为 `+f(.5*k*a*a)+' J，末态势能为 '+f(.5*k*b*b)+' J。'}
    }
  },
  ode:{
    formula:r`y''+p y'+q y=0,\quad y(0)=A,\quad y'(0)=B`,
    task:'填入两个常系数和两个初值。先判断特征根类型，再解出相应的两项常数。',
    fields:[['一阶项 p',-3],['零阶项 q',2],['初值 A',1],['初始导数 B',0]],
    choices:[['有重根',[2,1,1,0]],['简谐振动',[0,4,1,2]],['衰减振动',[2,5,2,0]]],
    solve:(p,q,a,b)=>{
      const d=discriminant(p*p-4*q,p*p+Math.abs(4*q))
      let root:string,solution:string,detail:string
      let u=a,v:number
      if(d>0){
        const [s,t]=zeros(1,p,q)
        root=f(s)+'，'+f(t)
        u=(t*a-b)/(t-s);v=(b-s*a)/(t-s)
        solution=r`y=C_1e^{r_1x}+C_2e^{r_2x}`
        detail=r`按从小到大把两根记为 $r_1,r_2$。联立 $C_1+C_2=A$、$r_1C_1+r_2C_2=B$。`
      }else{
        const t=-p/2
        root=f(t)+'（二重）';v=b-t*a
        solution=r`y=(C_1+C_2x)e^{rx}`
        detail=r`重根为 $r$，第二个解要多乘 $x$。代入得到 $C_1=A$，$C_2=B-rA$。`
        if(d<0){
          const omega=Math.sqrt(-d)/2
          root=f(t)+' ± '+f(omega)+'i';v/=omega
          solution=r`y=e^{\alpha x}(C_1\cos\beta x+C_2\sin\beta x)`
          detail=r`令两根为 $\alpha\pm i\beta$。代入得到 $C_1=A$，$C_2=(B-\alpha A)/\beta$。`
        }
      }
      return {values:[['判别式',d],['特征根',root],['C₁',u],['C₂',v]],
        why:r`特征方程为 $r^2+pr+q=0$。`+detail+'\n$$'+solution+'$$\n把表中的常数代入，得到满足初值的特解。'}
    }
  },
  hessian:{
    formula:r`f=\tfrac12ax^2+bxy+\tfrac12cy^2+dx+ey,\quad D=ac-b^2`,
    task:'求解两个一阶偏导数同时为零的点。判别式等于零时，进一步检查原方程和函数本身。',
    fields:[['系数 a',4],['系数 b',1],['系数 c',2],['一次项 d',-2],['一次项 e',4]],
    choices:[['鞍点',[1,2,1,1,-1]],['一条极小点直线',[1,1,1,-2,-2]],['没有驻点',[1,1,1,-2,-3]],['极大点',[-1,0,-1,1,1]]],
    solve:(a,b,c,d,e)=>{
      const D=discriminant(a*c-b*b,Math.abs(a*c)+b*b)
      const u=discriminant(b*e-c*d,Math.abs(b*e)+Math.abs(c*d)),v=discriminant(b*d-a*e,Math.abs(b*d)+Math.abs(a*e))
      const why=r`梯度为零给出 $ax+by=-d$ 和 $bx+cy=-e$。`
      if(D===0){
        const zero=a===0&&b===0&&c===0
        if(u!==0||v!==0||zero&&(d!==0||e!==0))return {values:[['判别式',0],['结论','无驻点']],why:why+'两式不相容，不能套用二阶判别法。'}
        if(zero)return {values:[['判别式',0],['结论','常函数']],why:'所有系数都为 0。任一点都同时给出最大值和最小值。'}
        const direction=a!==0?a:c
        const value=a!==0?-.5*d*d/a:-.5*e*e/c
        const line=a!==0?f(a)+'x'+sign(b)+'y='+f(-d):f(c)+'y='+f(-e)
        return {values:[['判别式',D],['驻点集合',line],['类型',direction>0?'非严格极小':'非严格极大'],['极值',value]],
          why:why+'两式给出同一条直线。此时常规二阶判别式不能单独下结论。原函数配方后只剩一个平方项与常数，平方项的系数符号决定这条直线上取得的极值类型。'}
      }
      const x=u/D,y=v/D
      return {values:[['驻点',vector(x,y)],['判别式',D],['类型',D<0?'鞍点':a>0?'严格极小':'严格极大'],['驻点处函数值',.5*(d*x+e*y)]],
        why:why+'解得驻点后，考察 Hessian 的行列式。'+(D<0?'判别式小于零，二次项沿不同方向可正可负。':'判别式大于零，第一顺序主子式 a 的符号决定是极小还是极大。')}
    }
  },
  ellipse:{
    formula:r`f=px+qy,\quad \frac{x^2}{a^2}+\frac{y^2}{b^2}=1`,
    task:'在线性目标函数沿椭圆变化时，求最大值、最小值和对应的坐标。',
    fields:[positive('横半轴 a',2),positive('纵半轴 b',1),['系数 p',3],['系数 q',4]],
    choices:[['只看横坐标',[3,1,1,0]],['反转方向',[2,1,-3,-4]],['目标为常数',[2,1,0,0]]],
    solve:(a,b,p,q)=>{
      const M=Math.hypot(a*p,b*q)
      if(!M)return {values:[['最大值',0],['最小值',0]],why:'目标函数恒等于 0，椭圆上的每个点都是取值点。'}
      const x=a*a*p/M,y=b*b*q/M
      return {values:[['最大值',M],['最大值点',vector(x,y)],['最小值',-M],['最小值点',vector(-x,-y)]],
        why:r`拉格朗日方程给出 $p=2\lambda x/a^2$ 和 $q=2\lambda y/b^2$。代回椭圆方程，得 $2\lambda=\pm\sqrt{a^2p^2+b^2q^2}$。两个候选点关于原点对称，目标函数值互为相反数。`}
    }
  },
  triangle:{
    formula:r`f=ax+by+c,\quad\iint_D f\,dA=|D|f(G)`,
    task:'D 是三个顶点围成的三角形，G 是其重心。线性函数与常数项可以合在一起按重心取值。',
    fields:[['A 横坐标',0],['A 纵坐标',0],['B 横坐标',2],['B 纵坐标',0],['C 横坐标',0],['C 纵坐标',3],['系数 a',1],['系数 b',1],['常数 c',0]],
    choices:[['直角三角形',[0,0,1,0,0,1,1,1,0]],['求面积',[1,1,3,4,2,-1,0,0,1]]],
    solve:(x,y,u,v,s,t,a,b,c)=>{
      const S=Math.abs((u-x)*(t-y)-(v-y)*(s-x))/2
      ensure(S>0,'三个点共线，不能围成非退化三角形。')
      const g=(x+u+s)/3,h=(y+v+t)/3,z=a*g+b*h+c
      return {values:[['重心 G',vector(g,h)],['三角形面积',S],['重心函数值',z],['积分结果',S*z]],
        why:r`以 A 为起点，把两条边向量组成二阶行列式。取绝对值再除以 2 得到面积。三角形的重心是三个顶点坐标的平均值，故 $x$ 和 $y$ 的区域平均值分别等于重心坐标。这个简化只适用于仿射函数。`}
    }
  },
  radius:{
    formula:r`\sum_{n=1}^{\infty}\frac{(x-a)^n}{R^n n^p},\quad R>0`,
    task:'先用比值法求半径。左右端点要分别代回，比较正项级数和交错级数。',
    fields:[['展开中心 a',2],positive('尺度 R',3),['幂次 p',1]],
    choices:[['两端收敛',[0,1,2]],['左端条件收敛',[1,2,.5]],['两端发散',[1,2,0]]],
    solve:(a,R,p)=>({values:[['收敛半径',R],['收敛域',(p>0?'[':'(')+f(a-R)+', '+f(a+R)+(p>1?']':')')],
      ['左端点',p>1?'绝对收敛':p>0?'条件收敛':'发散'],['右端点',p>1?'绝对收敛':'发散'],['收敛区间',vector(a-R,a+R)]],
      why:r`相邻项绝对值之比的极限为 $|x-a|/R$。在右端点得到 $\sum 1/n^p$，要求 $p>1$。在左端点得到 $\sum(-1)^n/n^p$，当 $p>0$ 时可用莱布尼茨判别法。当 $p\le0$ 时通项不趋于 0。`})
  },
  plane:{
    formula:r`\boldsymbol n=\overrightarrow{AB}\times\overrightarrow{AC},\quad d=\frac{|\boldsymbol n\cdot\overrightarrow{AP}|}{|\boldsymbol n|}`,
    task:'输入 A、B、C 三点确定平面，再输入 P 点求它到平面的距离。',
    fields:[['A 的 x',1],['A 的 y',0],['A 的 z',0],['B 的 x',0],['B 的 y',1],['B 的 z',0],['C 的 x',0],['C 的 y',0],['C 的 z',1],['P 的 x',0],['P 的 y',0],['P 的 z',0]],
    choices:[['水平面',[0,0,2,1,0,2,0,1,2,1,2,5]],['P 在平面内',[0,0,0,1,0,0,0,1,0,3,2,0]]],
    solve:(x,y,z,x1,y1,z1,x2,y2,z2,i,j,k)=>{
      const [u,v,w]=[x1-x,y1-y,z1-z],[s,t,h]=[x2-x,y2-y,z2-z]
      const a=v*h-w*t,b=w*s-u*h,c=u*t-v*s,L=Math.hypot(a,b,c)
      ensure(L>1e-12*Math.hypot(u,v,w)*Math.hypot(s,t,h),'三点重合、共线或过于接近共线，请检查坐标。')
      const d=-(a*x+b*y+c*z)
      return {values:[['法向量',vector(a,b,c)],['单位法向量',vector(a/L,b/L,c/L)],['平面常数 D',d],['点面距离',Math.abs(a*i+b*j+c*k+d)/L]],
        why:'两条边向量分别为 '+vector(u,v,w)+' 和 '+vector(s,t,h)+'。用叉积的三个分量作法向量，则平面方程为 '+f(a)+'x'+sign(b)+'y'+sign(c)+'z'+sign(d)+' = 0。将 P 的坐标代入左端，取绝对值，除以法向量长度。'}
    }
  },
  green:{
    formula:r`\oint_L( ax+by )\,dx+( cx+dy )\,dy,\quad x^2/u^2+y^2/v^2=1`,
    task:'沿椭圆边界积分。方向填 1 表示逆时针，−1 表示顺时针。',
    fields:[['a',0],['b',-1],['c',1],['d',0],positive('半轴 u',2),positive('半轴 v',1),['方向',1,-1,1,true]],
    choices:[['倒转方向',[0,-1,1,0,2,1,-1]],['保守场',[1,2,2,1,3,1,1]]],
    solve:(_a,b,c,_d,u,v,s)=>{
      ensure(Math.abs(s)===1,'方向只能是 1 或 −1。')
      return {values:[['Qₓ − Pᵧ',c-b],['椭圆面积',PI*u*v],['曲线积分',s*(c-b)*PI*u*v],['系数（乘 π）',s*(c-b)*u*v]],
        why:r`先按逆时针取正向，格林公式把曲线积分化成区域上 $Q_x-P_y=c-b$ 的积分。与 $a,d$ 相乘的两项对交叉变量求偏导后都为 0。`+(s<0?'给定顺时针方向，结果乘以 −1。':'当前方向正好与区域正向一致。')}
    }
  },
  gauss:{
    formula:r`\boldsymbol F=(ax,by,cz),\quad \iint_\Sigma\boldsymbol F\cdot\boldsymbol n\,dS=\iiint_V\nabla\cdot\boldsymbol F\,dV`,
    task:'计算线性向量场穿过闭球面的通量。方向填 1 表示外法向，−1 表示内法向。',
    fields:[['a',1],['b',2],['c',-1],positive('球半径 R',2),['方向',1,-1,1,true]],
    choices:[['零散度',[1,2,-3,2,1]],['向内',[1,1,1,1,-1]]],
    solve:(a,b,c,R,s)=>{
      ensure(Math.abs(s)===1,'方向只能是 1 或 −1。')
      const d=a+b+c,V=4*PI*R**3/3
      return {values:[['散度',d],['球体积',V],['通量',s*d*V]],
        why:'场在球内和边界上连续可微。三项偏导之和为常数 '+f(d)+'，所以只需乘球体积。'+(s<0?'内法向与高斯公式约定相反，最终取负。':'外法向符合高斯公式。')+'本例不依赖球心位置。'}
    }
  },
  demand:{
    formula:r`q=a-bp,\quad E=-\frac p q\frac{dq}{dp},\quad MR=\frac{d(pq)}{dq}`,
    task:'按需求弹性的非负惯例计算。比较弹性与 1 的大小，检验降价能否增加总收益。',
    fields:[positive('需求截距 a',100),positive('需求斜率绝对值 b',2),['价格 p',30,0,1e6]],
    choices:[['单位弹性',[100,2,25]],['缺乏弹性',[100,2,10]],['富有弹性',[100,2,40]]],
    solve:(a,b,p)=>{
      const q=a-b*p
      ensure(q>0,'需求量需为正，请让价格低于 '+f(a/b)+'。')
      const E=b*p/q,MR=(a-2*q)/b
      return {values:[['需求量',q],['价格弹性',E],['总收益',p*q],['边际收益',MR]],
        why:r`需求对价格的导数为 $-b$，故 $E=bp/q$。把价格改写成数量的函数 $p=(a-q)/b$，再对收益求导，得到 $MR=(a-2q)/b$。`+
          (Math.abs(E-1)<1e-12?'此处总收益达到最大。':E>1?'此处小幅降价会增加总收益。':'此处小幅提价会增加总收益。')+
          '若采用带符号的需求弹性定义，结果取相反数。'}
    }
  }
}
