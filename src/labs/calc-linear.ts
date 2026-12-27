import {ensure,tex as r} from './common'
import {count,discriminant,f,par,vector,zeros,type Model,type Parameter} from './compute'
import {asMatrix,multiply,identity,type Matrix} from './matrix'

export const det2=(a:number,b:number,c:number,d:number)=>discriminant(a*d-b*c,Math.abs(a*d)+Math.abs(b*c))
const fields2:Parameter[]=[['a₁₁',1],['a₁₂',2],['a₂₁',2],['a₂₂',1]]
const A=r`A=\begin{pmatrix}a_{11}&a_{12}\\a_{21}&a_{22}\end{pmatrix}`
function summary(m:Matrix){return m.map(row=>'['+row.map(v=>v.text()).join(', ')+']').join(' ')}
function validRanks(m:number,n:number,r:number,R:number){
  ensure(r<=Math.min(m,n),'系数矩阵的秩不能超过行数或列数。')
  ensure(r<=R&&R<=Math.min(r+1,m),'增加一个常数列后，秩只能不变或增加 1，并且不能超过行数。')
}
function classify(a:number,c:number,d:number){
  if(d<0)return {p:1,n:1}
  if(d>0)return a>0?{p:2,n:0}:{p:0,n:2}
  return {p:Number(a+c>0),n:Number(a+c<0)}
}
export const algebra:Record<string,Model>={
  det3:{
    formula:r`\det A=a_{11}A_{11}+a_{12}A_{12}+a_{13}A_{13}`,
    task:'从上到下逐行输入，按第一行展开，注意中间一项的符号。',
    fields:[['a₁₁',1],['a₁₂',2],['a₁₃',-1],['a₂₁',2],['a₂₂',1],['a₂₃',1],['a₃₁',1],['a₃₂',-1],['a₃₃',3]],
    choices:[['两行相同',[1,2,3,4,5,6,1,2,3]],['上三角',[2,1,3,0,-3,4,0,0,5]]],
    solve:(a,b,c,d,e,f0,g,h,i)=>{
      const p=det2(e,f0,h,i),q=-det2(d,f0,g,i),s=det2(d,e,g,h)
      return {values:[['行列式',a*p+b*q+c*s],['A₁₁',p],['A₁₂',q],['A₁₃',s]],
        table:{head:['位置','元素','余子式','代数余子式','本项贡献'],rows:[['(1,1)',a,p,p,a*p],['(1,2)',b,-q,q,b*q],['(1,3)',c,s,s,c*s]]},
        why:r`划去第 1 行和第 $j$ 列，剩余的二阶行列式是余子式 $M_{1j}$。乘 $(-1)^{1+j}$ 得代数余子式。沿第一行展开，依次是 `+[a*p,b*q,c*s].map(f).join('，')+'，三项相加即可。'}
    }
  },
  vandermonde:{
    formula:r`V=\det(x_i^{\,j-1})_{4\times4}=\prod_{1\le i<j\le4}(x_j-x_i)`,
    task:'四行的节点依次是 x₁ 到 x₄，各行从 1 开始按升幂排列。交换两个节点看看符号。',
    fields:[['x₁',1],['x₂',2],['x₃',3],['x₄',4]],
    choices:[['交换前两行',[2,1,3,4]],['重复节点',[1,2,2,4]]],
    solve:(...v)=>{
      let value=1
      const rows:(string|number)[][]=[]
      for(let i=0;i<3;i++)for(let j=i+1;j<4;j++){
        const d=v[j]-v[i]
        value*=d
        rows.push(['x'+(j+1)+' − x'+(i+1),d,value])
      }
      return {values:[['范德蒙德行列式',value],['互异节点数',new Set(v).size]],
        table:{head:['差因子','因子值','累计乘积'],rows},
        why:'四个节点一共给出六个两两差。按行从上往下，用后面的节点减前面的节点。'+(value===0?'有两行相同，行列式为 0。':'交换两行，行列式变号。全体节点互异，所以范德蒙德矩阵可逆。')}
    }
  },
  'det-factor':{
    formula:r`\det B=(-1)^s k\,t^n\det A`,
    task:'对 n 阶矩阵交换 s 次不同的两行，给一行乘 k，最后给整个矩阵乘 t。把一行的倍数加到另一行，行列式不变。',
    fields:[count('阶数 n',3,12,2),['原行列式',-2],count('交换次数 s',1,1000),['单行倍数 k',2],['整体倍数 t',3]],
    choices:[['只乘一行',[3,5,0,-2,1]],['整体乘 −2',[3,5,0,1,-2]],['整体取相反数',[4,3,0,1,-1]]],
    solve:(n,d,s,k,t)=>{
      const v=(-1)**s*k*t**n
      return {values:[['整体变换因子',t**n],['总倍数',v],['新行列式',d*v]],
        why:'交换 '+s+' 次给出符号因子 '+(-1)**s+'。只乘一行，提出一次 '+par(k)+'。整体乘法使 '+n+' 行都多出一次因子 '+par(t)+'，因此要取 '+n+' 次方。'}
    }
  },
  adj:{
    formula:r`AA^*=|A|I,\quad |A^*|=|A|^{n-1}`,
    task:'给出方阵阶数和秩，判断伴随矩阵的秩。若原矩阵满秩，行列式用原行列式的幂表示。',
    fields:[count('阶数 n',4,100,1),count('秩 r(A)',3,100)],
    choices:[['满秩',[4,4]],['少两秩',[4,2]],['一阶零矩阵',[1,0]]],
    solve:(n,k)=>{
      ensure(k<=n,'秩不能大于阶数。')
      if(n===1)return {values:[['伴随矩阵的秩',1],['伴随矩阵行列式',1]],why:'一阶矩阵的伴随矩阵约定为 [1]，即使原矩阵为零也成立。'}
      return {values:[['伴随矩阵的秩',k===n?n:k===n-1?1:0],['伴随矩阵行列式',k===n?'$|A|^{'+(n-1)+'}$':0]],
        why:k===n?r`原矩阵可逆，故 $A^*=|A|A^{-1}$ 也可逆。两端取行列式即可得到幂次。`:k===n-1?
          r`至少有一个 $n-1$ 阶子式非零，所以伴随矩阵非零。再由 $AA^*=0$，伴随矩阵各列都落在一维零空间内，秩只能是 1。`:
          r`所有 $n-1$ 阶子式都为零，伴随矩阵为零矩阵。`}
    }
  },
  power:{
    formula:A+r`,\quad A^0=I,\quad A^{2k}=(A^k)^2`,
    task:'输入二阶整数矩阵，用连续平方和二进制分解核对矩阵幂。表中每行列出对应的二次幂。',
    fields:[...fields2.map(([s,v]):Parameter=>[s,v,-20,20,true]),count('指数 n',5,80)],
    choices:[['单位上三角',[1,1,0,1,6]],['幂零矩阵',[0,1,0,0,5]],['零次幂',[1,2,3,4,0]]],
    solve:(a,b,c,d,n)=>{
      const base=asMatrix([[a,b].map(String),[c,d].map(String)])
      let y=identity(2),k=n,p=1,z=base
      const rows:(string|number)[][]=[]
      while(k>0){
        rows.push([p,summary(z),k%2?'乘入':'跳过'])
        if(k%2)y=multiply(y,z)
        k=Math.floor(k/2)
        if(k)z=multiply(z,z)
        p*=2
      }
      return {values:y.flatMap((row,i)=>row.map((v,j):[string,string]=>['结果第 '+(i+1)+' 行第 '+(j+1)+' 列',v.text()])),
        table:rows.length?{head:['指数','矩阵（按行）','是否使用'],rows}:undefined,
        why:n?'把 '+n+' 拆为 '+rows.filter(v=>v[2]==='乘入').map(v=>v[0]).join(' + ')+'。从单位阵开始，只乘入这些指数对应的幂。每个平方都按矩阵乘法计算。':'任意方阵的零次幂按定义为同阶单位阵。'}
    }
  },
  nullity:{
    formula:r`r(A)=r([A\mid b])\iff Ax=b\ \text{有解},\quad \dim\ker A=n-r(A)`,
    task:'m 个方程，n 个未知量。检查两个秩能否出现，再判断特解与齐次解各起什么作用。',
    fields:[count('方程数 m',3,1000,1),count('未知量 n',5,1000,1),count('系数矩阵秩',2,1000),count('增广矩阵秩',2,1000)],
    choices:[['超定仍唯一',[5,3,3,3]],['矛盾约束',[3,4,2,3]],['零系数',[3,4,0,0]]],
    solve:(m,n,rA,rB)=>{
      validRanks(m,n,rA,rB)
      return {values:[['Ax = b',rA<rB?'无解':rA===n?'唯一解':'无穷多解'],['齐次解空间维数',n-rA],['主元数',rA]],
        why:(rA!==rB?'增广矩阵多了一个主元，方程组中有矛盾。':rA===n?'两秩相等且等于未知数个数，没有自由变量。':'两秩相等，从任意特解出发加上全部齐次解，得到非齐次方程组的所有解。')+'齐次方程组始终有零解，其基础解系含 '+(n-rA)+' 个向量。'}
    }
  },
  cramer:{
    formula:r`A\binom{x}{y}=\binom{u}{v},\quad x=\frac{D_x}{D},\quad y=\frac{D_y}{D}\quad(D\ne0)`,
    task:'用常数列分别替换系数矩阵的第一列和第二列。主行列式为零时改用秩判断。',
    fields:[...fields2,['右端 u',4],['右端 v',5]],
    choices:[['无穷多解',[1,2,2,4,3,6]],['矛盾方程',[1,2,2,4,3,5]],['零矩阵',[0,0,0,0,1,0]]],
    solve:(a,b,c,d,u,v)=>{
      const D=det2(a,b,c,d),x=det2(u,b,v,d),y=det2(a,u,c,v)
      const zero=[a,b,c,d].every(v=>v===0)
      const bad=zero?!!u||!!v:!!x||!!y
      return {values:[['D',D],['Dₓ',x],['Dᵧ',y],['解',D?vector(x/D,y/D):bad?'无解':'无穷多解']],
        why:r`令 $D=a_{11}a_{22}-a_{12}a_{21}$，$D_x=u a_{22}-a_{12}v$，$D_y=a_{11}v-u a_{21}$。`+(D?'主行列式非零，可用克拉默法则相除。':
          '主行列式为零，克拉默法则无法直接使用。系数矩阵秩为 '+(zero?0:1)+'，增广矩阵秩为 '+(Number(!zero)+Number(bad))+'，由两秩关系判断。')}
    }
  },
  eigen:{
    formula:A+r`,\quad \lambda^2-\operatorname{tr}(A)\lambda+\det(A)=0`,
    task:'在实数范围内考察二阶方阵。比较重特征值下的数量矩阵和只有一个特征向量方向的情形。',
    fields:fields2,choices:[['重根可对角化',[2,0,0,2]],['重根不可对角化',[2,1,0,2]],['复根',[0,-1,1,0]]],
    solve:(a,b,c,d)=>{
      const t=a+d,k=det2(a,b,c,d),D=discriminant((a-d)**2+4*b*c,(a-d)**2+Math.abs(4*b*c))
      const scalar=a===d&&b===0&&c===0,ok=D>0||D===0&&scalar
      const roots=D<0?f(t/2)+' ± '+f(Math.sqrt(-D)/2)+'i':D===0?f(t/2)+'（二重）':zeros(1,-t,k).map(f).join('，')
      return {values:[['迹',t],['行列式',k],['特征值',roots],['实相似对角化',ok?'可以':'不可以']],
        why:'特征多项式的判别式为 '+f(D)+'。'+(D>0?'两个不同的实特征值各自至少给出一个特征向量，且二者线性无关。':
          D<0?'两个共轭复根在实数域中无法作为实对角矩阵的对角元。':scalar?'此矩阵本身就是数量矩阵，可以取任意一组基。':'只有一个二重特征值，且 A 不是数量矩阵。其特征子空间只有一维，无法找齐两个线性无关的特征向量。')}
    }
  },
  trace:{
    formula:r`g(A)=aA^2+bA+cI,\quad \mu_i=g(\lambda_i)`,
    task:'已知一个三阶矩阵的三个实特征值，按代数重数重复输入。无需先找到特征向量。',
    fields:[['λ₁',-1],['λ₂',1],['λ₃',3],['二次项 a',1],['一次项 b',2],['常数 c',1]],
    choices:[['平方矩阵',[1,-2,3,1,0,0]],['重特征值',[2,2,3,0,1,-2]]],
    solve:(x,y,z,a,b,c)=>{
      const v=[x,y,z],mu=v.map(t=>(a*t+b)*t+c)
      return {values:[['变换后的特征值',mu.map(f).join('，')],['迹',mu.reduce((s,t)=>s+t)],['行列式',mu.reduce((s,t)=>s*t)]],
        table:{head:['原特征值','代入多项式后'],rows:v.map((v,i)=>[v,mu[i]])},
        why:'相似三角化时，矩阵多项式的对角元正是把原对角元逐个代入同一个多项式。求迹时相加，求行列式时相乘，重复的特征值也要按重数计入。'}
    }
  },
  sylvester:{
    formula:r`A=\begin{pmatrix}a&b&c\\b&d&e\\c&e&f\end{pmatrix},\quad A\succ0\iff D_1,D_2,D_3>0`,
    task:'只需输入上三角元素。顺序主子式出现零时，再看所有主子式，区分半正定和不定。',
    fields:[['a',2],['b',-1],['c',0],['d',2],['e',-1],['f',2]],
    choices:[['半正定',[1,1,1,1,1,1]],['不定',[1,0,0,0,1,1]],['负定',[-1,0,0,-2,0,-3]]],
    solve:(a,b,c,d,e,z)=>{
      const S=det2(a,b,b,d),T=det2(a,c,c,z),U=det2(d,e,e,z)
      const V=discriminant(a*U-b*(b*z-c*e)+c*(b*e-c*d),Math.abs(a*d*z)+Math.abs(2*b*c*e)+Math.abs(a*e*e)+Math.abs(d*c*c)+Math.abs(z*b*b))
      const semidef=S>=0&&T>=0&&U>=0
      const type=a>0&&S>0&&V>0?'正定':a<0&&S>0&&V<0?'负定':[a,b,c,d,e,z].every(x=>x===0)?'零矩阵':
        semidef&&[a,d,z,V].every(x=>x>=0)?'半正定':semidef&&[a,d,z,V].every(x=>x<=0)?'半负定':'不定'
      return {values:[['D₁',a],['D₂',S],['D₃',V],['结论',type]],
        table:{head:['阶数','所有主子式'],rows:[[1,[a,d,z].map(f).join('，')],[2,[S,T,U].map(f).join('，')],[3,V]]},
        why:'判断正定看左上角三个顺序主子式是否全正。负定则依次为负、正、负。判断半正定时要看全部主子式是否非负，不能只把顺序主子式的严格不等号改成等号可取。'+(type==='零矩阵'?'零矩阵同时半正定、半负定。':'')}
    }
  },
  square:{
    formula:r`Q=ax^2+2bxy+cy^2,\quad A=\begin{pmatrix}a&b\\b&c\end{pmatrix}`,
    task:'注意交叉项系数是 2b。先找一个非零的平方项，再完成配方。',
    fields:[['a',2],['b',1],['c',-1]],
    choices:[['调整顺序',[0,1,2]],['只含交叉项',[0,2,0]],['退化情形',[1,-1,1]]],
    solve:(a,b,c)=>{
      const D=det2(a,b,b,c)
      const {p,n}=classify(a,c,D)
      const form=a!==0?'Q='+f(a)+'(x + '+par(b/a)+'y)² + '+par(D/a)+'y²':c!==0?'Q='+f(c)+'(y + '+par(b/c)+'x)² + '+par(D/c)+'x²':
        b===0?'Q=0':'Q='+par(b/2)+'[(x+y)² − (x−y)²]'
      return {values:[['正惯性指数',p],['负惯性指数',n],['秩',p+n],['零系数数目',2-p-n]],
        why:form+'。'+(a===0&&c===0?'利用平方差把交叉项拆成两项。':'配出的两个平方项对应线性无关的新变量。')+'非零系数中正数和负数的个数分别给出正负惯性指数。合同变换不改变这两个数。'}
    }
  },
  basis:{
    formula:r`v=\alpha u_1+\beta u_2,\quad [v]_{\mathcal B}=(u_1,u_2)^{-1}v`,
    task:'给出两个向量作为新基的列，再输入旧基下的向量坐标，求同一个向量在新基下的坐标。',
    fields:[['u₁ 横坐标',1],['u₁ 纵坐标',1],['u₂ 横坐标',1],['u₂ 纵坐标',-1],['v 横坐标',4],['v 纵坐标',2]],
    choices:[['标准基',[1,0,0,1,3,4]],['旋转 90°',[0,1,-1,0,3,4]]],
    solve:(a,c,b,d,x,y)=>{
      const D=det2(a,b,c,d)
      ensure(D!==0,'两个向量线性相关，不能作为平面的一组基。')
      const u=det2(x,b,y,d)/D,v=det2(a,x,c,y)/D
      return {values:[['新基坐标',vector(u,v)],['过渡矩阵行列式',D],['还原旧坐标',vector(a*u+b*v,c*u+d*v)]],
        why:'把新基列向量依次拼成矩阵 P。因为旧坐标等于 P 乘新坐标，要求新坐标就要解线性方程组。把结果按 '+par(u)+' 倍第一列与 '+par(v)+' 倍第二列相加，可以还原原向量。'}
    }
  }
}
