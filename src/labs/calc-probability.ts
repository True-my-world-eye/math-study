import {ensure,percent,tex as r} from './common'
import {count,discriminant,f,positive,prob,vector,type Model,type Parameter} from './compute'
import {binomial,binomialRange,chiCDF,chiQuantile,choose,gammaRatio,normalCDF,normalQuantile,normalRange,poisson} from './stat'

const alpha:Parameter=['显著性水平 α',.05,.0001,.5]
const level:Parameter=['置信度 1 − α',.95,.5,.9999]
const samples:Parameter[]=[count('样本量 n',36,1000000,1),['样本均值',12],positive('已知标准差 σ',3,1e4)]
const nonzero=(x:number)=>Math.abs(x)>1e-13
const by=(n:number,d:number)=>d>0?n/d:'无定义'
const variance=(n:number,p:number)=>n*p*(1-p)
const cap=(v:number)=>Math.max(0,Math.min(1,v))
export const probability:Record<string,Model>={
  choose:{
    formula:r`A_n^k=\frac{n!}{(n-k)!},\quad C_n^k=\frac{n!}{k!(n-k)!}`,
    task:'在 n 个不同对象中取 k 个。先分清是否允许重复，再决定是否计入顺序。',
    fields:[count('对象数 n',10,100,1),count('取出数 k',3,100)],
    choices:[['取出全部',[5,5]],['多于对象数',[3,5]],['不取任何对象',[5,0]]],
    solve:(n,k)=>{
      let order=Number(k<=n)
      for(let i=0;i<k&&i<n;i++)order*=n-i
      return {values:[['不放回，有序',order],['不放回，无序',choose(n,k)],['放回，有序',n**k],['放回，无序',choose(n+k-1,k)]],
        why:r`不放回时，依次有 $n,n-1,\ldots$ 个可选对象。忽略顺序要再除以 $k!$。放回且有序时，每次有 n 种选法。放回且无序时，等价于把 k 个相同球分到 n 个不同盒子中，用隔板法得 $C_{n+k-1}^{k}$。`+(k>n?'抽取次数超过对象数，不放回的两种方案都不可行。':''),
        note:'较大的计数按有效数字显示。放回且忽略顺序时，各个无序结果一般不等可能。'}
    }
  },
  event:{
    formula:r`P(A\cup B)=P(A)+P(B)-P(AB),\quad P(A\mid B)=\frac{P(AB)}{P(B)}`,
    task:'已知两个事件及其交集的概率，检查它们是独立、交集概率为零，还是两者都不满足。',
    fields:[prob('P(A)',.4),prob('P(B)',.5),prob('P(AB)',.2)],
    choices:[['互斥',[.3,.4,0]],['独立',[.6,.4,.24]],['包含',[.7,.2,.2]]],
    solve:(a,b,k)=>{
      const lower=Math.max(0,a+b-1),upper=Math.min(a,b)
      ensure(k>=lower-1e-14&&k<=upper+1e-14,'交集概率必须介于 '+f(lower)+' 和 '+f(upper)+' 之间，才能保证各个区域的概率非负。')
      return {values:[['并集概率',cap(a+b-k)],['两者都不发生',cap(1-a-b+k)],['只发生 A',cap(a-k)],['只发生 B',cap(b-k)],
        ['P(A | B)',by(k,b)],['P(B | A)',by(k,a)],['相互独立',nonzero(k-a*b)?'否':'是'],['交集概率为零',k===0?'是':'否']],
        why:'独立性要求交集概率等于两者的乘积 '+f(a*b)+'。互斥则要求交集为空集。若交集概率为零，连续概率模型中交集仍可能非空。条件事件概率为零时，初等条件概率公式无定义。'}
    }
  },
  binomial:{
    formula:r`X\sim B(n,p),\quad P(X=k)=\binom nk p^k(1-p)^{n-k}`,
    task:'独立重复试验 n 次，每次成功概率都是 p。比较恰好 k 次、至多 k 次和至少 k 次。',
    fields:[count('试验次数 n',10,1000,1),prob('成功概率 p',.3),count('成功次数 k',3,1000)],
    choices:[['至少一次',[8,.2,1]],['零次成功',[10,.15,0]],['必然成功',[5,1,5]]],
    solve:(n,p,k)=>{
      ensure(k<=n,'成功次数不能超过试验次数。')
      const point=binomial(n,p,k)
      return {values:[['恰好 k 次',point],['至多 k 次',binomialRange(n,p,0,k)],['至少 k 次',binomialRange(n,p,k,n)],['数学期望',n*p],['方差',variance(n,p)]],
        why:r`先选出 k 次成功的位置，再乘每种次序的概率。至多和至少都包含恰好 k 次，因此两者相加为 $1+P(X=k)$。由独立的 0–1 变量相加，$E(X)=np$，$D(X)=np(1-p)$。`}
    }
  },
  hyper:{
    formula:r`P(X=k)=\frac{\binom Mk\binom{N-M}{n-k}}{\binom Nn}`,
    task:'N 件产品中 M 件符合条件，不放回抽取 n 件，计算恰有 k 件符合条件的概率。',
    fields:[count('总数 N',40,300,1),count('符合条件 M',8,300),count('抽取件数 n',5,300),count('命中数 k',2,300)],
    choices:[['命中数不可达',[10,8,6,2]],['抽取全部',[20,4,20,4]],['单件总体',[1,1,1,1]]],
    solve:(N,M,n,k)=>{
      ensure(M<=N&&n<=N,'符合条件的件数和抽取件数均不能超过总件数。')
      const l=Math.max(0,n+M-N),u=Math.min(M,n),yes=choose(M,k),no=choose(N-M,n-k)
      return {values:[['可行的命中数',l+' 至 '+u],['恰好 k 件的概率',cap(yes*no/choose(N,n))],['期望',n*M/N],['方差',N===1?0:variance(n,M/N)*(N-n)/(N-1)]],
        why:k<l||k>u?'指定的命中数超出范围，满足要求的抽法为零。':
          '从符合条件的产品中选 '+k+' 件，有 '+f(yes)+' 种。从其余产品中选 '+(n-k)+' 件，有 '+f(no)+' 种。相乘后除以总选法 '+f(choose(N,n))+'。不放回会改变后一次的条件概率。'}
    }
  },
  wait:{
    formula:r`P(X=k)=(1-p)^{k-1}p,\quad P(X>k)=(1-p)^k`,
    task:'X 从 1 开始计数，表示首次成功所需的试验总次数。若题目问失败次数，记得减去 1。',
    fields:[['成功概率 p',.25,1e-6,1],count('试验次数 k',4,1000000,1)],
    choices:[['首次即成功',[.4,1]],['低概率事件',[.01,100]]],
    solve:(p,k)=>({values:[['第 k 次首次成功',(1-p)**(k-1)*p],['k 次后仍未成功',(1-p)**k],['k 次内成功',-Math.expm1(k*Math.log1p(-p))],['期望次数',1/p],['方差',(1-p)/p**2]],
      why:'要到第 '+k+' 次才首次成功，前 '+(k-1)+' 次必须全部失败。若已知前几次都没成功，后面等待的次数仍服从原分布，这就是无记忆性。'})
  },
  poisson:{
    formula:r`X\sim P(\lambda t),\quad P(X=k)=e^{-\lambda t}\frac{(\lambda t)^k}{k!}`,
    task:'给出单位时间内的平均发生次数和观察时长，先将泊松参数换到同一时间尺度。',
    fields:[['单位时间平均次数 λ',2,0,100],['观察时长 t',1.5,0,10],count('观测次数 k',2,2000)],
    choices:[['没有事件',[2,.5,0]],['均值较大',[10,4,42]]],
    solve:(lambda,t,k)=>{
      const mu=lambda*t
      return {values:[['恰好 k 次',poisson(mu,k)],['至多 k 次',gammaRatio(k+1,mu,true)],['至少 k 次',k===0?1:gammaRatio(k,mu)],['期望与方差',mu]],
        why:'若事件按齐次泊松过程发生，观察 '+f(t)+' 个单位时间，期望次数是 '+f(mu)+'，方差也是这个数。先求零次的概率，用相邻项关系 '+r`$P(X=j+1)=P(X=j)\lambda t/(j+1)$ 逐项累积即可。`}
    }
  },
  exp:{
    formula:r`P(X>t)=e^{-\lambda t},\quad P(X>s+t\mid X>s)=P(X>t)`,
    task:'以发生率 λ 参数化指数分布。输入已经等待的时间 s 和还需再等的时间 t。',
    fields:[positive('发生率 λ',.5),['已经等待 s',2,0,1000],['追加等待 t',3,0,1000]],
    choices:[['从零开始',[.5,0,3]],['已等待很久',[.5,20,3]]],
    solve:(a,s,t)=>({values:[['超过 s 的概率',Math.exp(-a*s)],['超过 s+t 的概率',Math.exp(-a*(s+t))],['条件概率',Math.exp(-a*t)],['平均等待时间',1/a],['方差',1/a**2]],
      why:r`用条件概率公式写成 $e^{-\lambda(s+t)}/e^{-\lambda s}$，约去与 $s$ 有关的因子，结果只与追加时间 $t$ 有关。这里的参数是发生率，均值是它的倒数。`})
  },
  joint:{
    formula:r`P(X=i,Y=j)=\frac{w_{ij}}{\sum w_{ij}},\quad i,j\in\{0,1\}`,
    task:'输入四格表的非负权重或计数，行对应 X，列对应 Y。先归一化，再求边缘与条件概率。',
    fields:[['w₀₀',3,0,1e6],['w₀₁',1,0,1e6],['w₁₀',2,0,1e6],['w₁₁',4,0,1e6]],
    choices:[['独立情形',[1,2,2,4]],['完全同向',[1,0,0,1]],['完全反向',[0,1,1,0]]],
    solve:(a,b,c,d)=>{
      const n=a+b+c+d
      ensure(n>0,'四个权重不能同时为 0。')
      const x=(c+d)/n,y=(b+d)/n,D=discriminant(a*d-b*c,a*d+b*c)
      return {values:[['P(X = 1)',x],['P(Y = 1)',y],['P(X = 1 | Y = 1)',by(d,b+d)],['P(Y = 1 | X = 1)',by(d,c+d)],['协方差',D/n**2],['是否独立',D?'否':'是']],
        table:{head:['联合分布','Y = 0','Y = 1','边缘'],rows:[['X = 0',a/n,b/n,(a+b)/n],['X = 1',c/n,d/n,x],['边缘',(a+c)/n,y,1]]},
        why:r`对 0–1 变量，$E(XY)=P(X=1,Y=1)$。协方差等于右下格概率减去两个边缘概率的乘积。这里恰好可以用四格表交叉乘积是否相等判断独立性。一般的随机变量不能仅由协方差为 0 推出独立。`}
    }
  },
  cov:{
    formula:r`D(aX+bY)=a^2\sigma_X^2+b^2\sigma_Y^2+2ab\rho\sigma_X\sigma_Y`,
    task:'输入两个标准差、相关系数及线性组合的系数。比较求和、求差时交叉项的符号。',
    fields:[positive('标准差 σₓ',2),positive('标准差 σᵧ',3),['相关系数 ρ',.6,-1,1],['a',1],['b',-1]],
    choices:[['相加',[2,3,.6,1,1]],['不相关',[2,3,0,1,-1]],['完全抵消',[2,2,1,1,-1]]],
    solve:(x,y,h,a,b)=>{
      const cross=2*a*b*x*y*h,v=(a*x+h*b*y)**2+(1-h*h)*(b*y)**2
      return {values:[['协方差',h*x*y],['交叉项',cross],['线性组合方差',v],['线性组合标准差',Math.sqrt(v)]],
        why:'协方差等于相关系数乘两个标准差。线性组合的方差需要加上 '+f(cross)+' 这一项。'+(h===0?'不相关时交叉项为零，不需要额外假设独立。':'若改为求差，注意 b 的符号也影响交叉项。')+'加上常数不改变方差。'}
    }
  },
  markov:{
    formula:r`P(|\bar X-\mu|\ge\varepsilon)\le\frac{\sigma^2}{n\varepsilon^2}`,
    task:'对独立同分布且方差有限的样本，计算均值偏离总体均值的概率上界，再反推所需样本量。',
    fields:[positive('总体标准差 σ',2),count('样本量 n',100,10000000,1),positive('允许偏差 ε',.5),['目标概率上界 δ',.05,.0001,1]],
    choices:[['界大于 1',[2,3,.1,.1]],['增加样本量',[2,1000,.5,.05]]],
    solve:(s,n,e,t)=>{
      const u=s*s/(n*e*e),k=s*s/(t*e*e)
      return {values:[['均值方差',s*s/n],['偏离概率上界',Math.min(1,u)],['落入开区间的概率下界',Math.max(0,1-u)],['满足目标的充分样本量',t===1?1:Math.ceil(k-1e-14*k)]],
        why:'样本均值的方差为总体方差除以样本量。将它代入切比雪夫不等式得到 '+f(u)+'，概率上界再与 1 取较小者。反解得到的样本量只是一条充分条件，实际所需可能更少。'}
    }
  },
  clt:{
    formula:r`P(l\le\bar X\le h)\approx\Phi\left(\frac{h-\mu}{\sigma/\sqrt n}\right)-\Phi\left(\frac{l-\mu}{\sigma/\sqrt n}\right)`,
    task:'把总体的标准差换成均值的标准误。比较样本量增大后，同一固定区间的覆盖概率。',
    fields:[['总体均值 μ',10],positive('总体标准差 σ',4),count('样本量 n',64,1000000,1),['左端 l',9],['右端 h',11]],
    choices:[['样本量 16',[10,4,16,9,11]],['样本量 100',[10,4,100,9,11]]],
    solve:(u,s,n,l,h)=>{
      ensure(h>l,'右端点需要大于左端点。')
      const se=s/Math.sqrt(n),a=(l-u)/se,b=(h-u)/se
      return {values:[['标准误',se],['标准化端点',vector(a,b)],['近似概率',normalRange(a,b)]],
        why:'独立同分布，且有有限非零方差时，标准化样本均值的分布随样本量增大趋于标准正态。若总体本身正态，这个计算对任意样本量都是精确的。',
        note:'非正态总体的近似精度还取决于偏态和尾部，不能仅靠样本量判断。'}
    }
  },
  laplace:{
    formula:r`X\sim B(n,p),\quad P(l\le X\le h)\approx P(l-0.5\le Y\le h+0.5)`,
    task:'用同均值、同方差的正态变量 Y 近似二项变量 X。区间包含左右端点。',
    fields:[count('试验次数 n',100,1000,1),['成功概率 p',.4,.0001,.9999],count('左端 l',36,1000),count('右端 h',44,1000)],
    choices:[['小概率',[20,.05,0,1]],['只取一个值',[100,.5,50,50]],['对称区间',[200,.5,90,110]]],
    solve:(n,p,l,h)=>{
      ensure(l<=h&&h<=n,'请满足 0 ≤ 左端 ≤ 右端 ≤ n。')
      const u=n*p,s=Math.sqrt(variance(n,p))
      const exact=binomialRange(n,p,l,h),uncorrected=normalRange((l-u)/s,(h-u)/s),adjusted=normalRange((l-.5-u)/s,(h+.5-u)/s)
      return {values:[['二项精确求和',exact],['未作修正',uncorrected],['连续性修正',adjusted],['修正后绝对误差',Math.abs(adjusted-exact)]],
        why:'正态近似利用均值 '+f(u)+' 和标准差 '+f(s)+'。把每个整数看成宽度为 1 的小区间，包含两端的区间从 '+f(l-.5)+' 延伸到 '+f(h+.5)+'。再减去均值、除以标准差，查标准正态分布函数。',
        note:Math.min(u,n-u)<5?'成功次数或失败次数的期望较小，这个例子应优先看二项分布的直接计算。':undefined}
    }
  },
  df:{
    formula:r`\frac{(n-1)S^2}{\sigma^2}\sim\chi^2(n-1),\quad\frac{\bar X-\mu}{S/\sqrt n}\sim t(n-1)`,
    task:'两组样本独立，分别来自正态总体。考察单样本、合并方差与方差比的自由度。',
    fields:[count('第一组样本数 n',12,10000,2),count('第二组样本数 m',20,10000,2)],
    choices:[['两组等大',[10,10]],['调换顺序',[20,12]]],
    solve:(n,m)=>({values:[['第一组 χ² 与 t',n-1],['第二组 χ² 与 t',m-1],['标准化方差比 F',vector(n-1,m-1)],['等方差合并 t',n+m-2]],
      why:r`每组用样本均值代替未知总体均值，离均差的和为 0，各损失一个自由度。以第一组为分子，
$$\frac{S_1^2/\sigma_1^2}{S_2^2/\sigma_2^2}\sim F(n-1,m-1).$$
取倒数时，分子和分母的自由度也要交换。合并 t 的自由度只在两总体方差相同且使用合并样本方差时适用。`})
  },
  mle:{
    formula:r`X_i\sim U[0,\theta],\quad \hat\theta_{\rm MM}=2\bar X,\quad \hat\theta_{\rm ML}=X_{(n)}`,
    task:'已知独立样本的大小、均值和最大值。比较两种估计，再把最大值修正成无偏估计。',
    fields:[count('样本量 n',5,100000,1),positive('样本均值',3),positive('样本最大值',5)],
    choices:[['矩估计低于最大值',[6,2,5]],['单个样本',[1,2,2]],['样本都相同',[4,3,3]]],
    solve:(n,m,t)=>{
      ensure(m<=t&&n*m>=t-1e-13*t,'非负样本的均值不应超过最大值，样本总和也不能小于最大值。')
      return {values:[['矩估计',2*m],['极大似然估计',t],['最大值无偏修正',(n+1)*t/n]],
        why:r`由 $E(X)=\theta/2$ 得矩估计。似然函数在 $\theta\ge X_{(n)}$ 时为 $\theta^{-n}$，随参数递减，最大值在允许的最小参数处取得。再由 $E[X_{(n)}]=n\theta/(n+1)$ 得到无偏修正。`,
        note:2*m<t?'矩估计甚至小于已出现的最大观测值。它只匹配矩条件，未强制满足似然的支撑限制。':undefined}
    }
  },
  ci:{
    formula:r`\bar X\pm z_{\alpha/2}\frac{\sigma}{\sqrt n}`,
    task:'从正态总体独立抽样且总体方差已知，构造均值的双侧等尾置信区间。分位点下标表示上侧概率。',
    fields:[...samples,level],choices:[['90% 置信度',[36,12,3,.9]],['99% 置信度',[36,12,3,.99]],['样本量加倍',[72,12,3,.95]]],
    solve:(n,m,s,c)=>{
      const z=normalQuantile((1+c)/2),se=s/Math.sqrt(n),d=se*z
      return {values:[['置信下限',m-d],['置信上限',m+d],['标准正态分位点',z],['区间长度',2*d]],
        why:'标准误为 '+f(se)+'，两端各留 '+percent((1-c)/2)+' 的尾概率。分位点乘标准误得到半宽 '+f(d)+'。将样本均值分别减去、加上半宽，就得到置信区间。',
        note:'置信度反映重复抽样时这套区间构造方法的长期覆盖率。参数是固定的，抽样前的区间是随机的。'}
    }
  },
  ztest:{
    formula:r`H_0:\mu=\mu_0,\quad H_1:\mu\ne\mu_0,\quad Z=\frac{\bar X-\mu_0}{\sigma/\sqrt n}`,
    task:'从正态总体独立抽样且方差已知。在显著性水平 α 下，对总体均值做双侧检验。',
    fields:[...samples,['假设均值 μ₀',11],alpha],
    choices:[['不拒绝',[36,12,3,11.5,.05]],['减小显著性水平',[36,12,3,11,.01]],['拒绝',[100,12,3,11,.05]]],
    solve:(n,m,s,m0,a)=>{
      const z=(m-m0)*Math.sqrt(n)/s,p=2*normalCDF(-Math.abs(z)),c=normalQuantile(1-a/2)
      return {values:[['Z 统计量',z],['双侧 p 值',p],['临界绝对值',c],['检验结论',p<=a?'拒绝 H₀':'不拒绝 H₀']],
        why:r`原假设成立时 Z 服从标准正态分布。双侧 p 值为 $2\Phi(-|Z|)$。这里 p 值`+(p<=a?'不大于':'大于')+'显著性水平 '+f(a)+'，因此'+(p<=a?'拒绝原假设。':'不拒绝原假设。未拒绝不等同于证明原假设为真。'),
        note:'显著性水平控制原假设成立时误拒绝的概率。极小尾概率会受浮点精度限制。'}
    }
  },
  'variance-ci':{
    formula:r`\frac{(n-1)S^2}{\sigma^2}\sim\chi^2(n-1),\quad H_0:\sigma^2=\sigma_0^2`,
    task:'正态总体均值未知，样本方差以 n−1 为分母。分位点下标表示上侧概率，同时给出双侧等尾检验。',
    fields:[count('样本量 n',10,1000,2),positive('样本方差 S²',4,1e5),positive('假设方差 σ₀²',5,1e5),alpha],
    choices:[['方差过大',[10,12,4,.05]],['方差过小',[20,1,5,.05]],['提高置信度',[10,4,5,.01]]],
    solve:(n,s,v,a)=>{
      const df=n-1,L=chiQuantile(a/2,df),U=chiQuantile(1-a/2,df)
      const x=df*s/v,p=Math.min(1,2*Math.min(chiCDF(x,df),chiCDF(x,df,true)))
      return {values:[['自由度',df],['下、上分位点',vector(L,U)],['方差置信区间',vector(df*s/U,df*s/L)],['检验统计量',x],['双侧 p 值',p],['等尾检验',x<=L||x>=U?'拒绝 H₀':'不拒绝 H₀']],
        why:'用上侧分位数记号，两侧各留 '+percent(a/2)+'。统计量不超过 '+f(L)+' 或不低于 '+f(U)+' 时拒绝原假设。要得到置信度 '+percent(1-a)+' 的方差区间，对不等式取倒数时交换分位点的位置。\n'+
          r`$$\left(\frac{(n-1)S^2}{\chi^2_{\alpha/2}(n-1)},\frac{(n-1)S^2}{\chi^2_{1-\alpha/2}(n-1)}\right)$$`,
        note:'这里的输入和结果都是方差。若题目问标准差，请对两端开平方。'}
    }
  }
}
