import {Linear,Plane,Spot,blue,gold,mint} from './Graphs'
import {format as fmt,tex as r,arc,PI,near} from './common'
import {Line,Poly,Vector,rad,type Diagram} from './draw'

export const vectorGraphs:Record<string,Diagram>={
  linear:{
    formula:'',task:'把第二列改成第一列的两倍，再反向。观察面积何时变成零，何时改变方向。',
    inputs:[['a','第一列横坐标',-2,2,.05,1.4],['c','第一列纵坐标',-2,2,.05,-.25],['b','第二列横坐标',-2,2,.05,.45],['d','第二列纵坐标',-2,2,.05,1]],
    presets:[['单位变换',[1,0,0,1]],['剪切变换',[1,0,1.25,1]],['两列共线',[1,.5,2,1]],['翻转',[1,0,0,-1]]],
    render:(a,c,b,d)=>{
      const v=a*d-b*c,k=near(v)?0:v,rank=k?2:[a,b,c,d].every(v=>v===0)?0:1
      return {
        formula:r`A=\begin{pmatrix}`+a+'&'+b+r`\\`+c+'&'+d+r`\end{pmatrix},\quad \det A=ad-bc`,
        picture:<Linear a={a} b={b} c={c} d={d} height={286}/>,
        values:[['行列式',k,gold],['面积倍数',Math.abs(k),mint],['秩',rank],['方向',k>0?'保持':k<0?'反转':'退化']],
        why:'蓝色虚线表示单位正方形。两条有方向的边变换为矩阵两列。以它们为邻边的平行四边形面积等于行列式的绝对值。'+
          (rank===0?'两列全为零，所有点都映到原点。':rank===1?'两列线性相关，平面被压到一条直线上，矩阵不可逆。':'两列线性无关，矩阵可逆，面积比非零。')
      }
    }
  },
  projection:{
    formula:r`p=\frac{v^\mathsf{T}u}{u^\mathsf{T}u}u,\qquad w=v-p`,
    task:'移动金色向量的终点，或者转动绿色基向量。让投影为零，再试着让垂直分量为零。',
    inputs:[['x','向量 v 横坐标',-3,3,.1,2],['y','向量 v 纵坐标',-2.4,2.4,.1,2],['\\theta','基向量方向（度）',-90,90,1,20]],
    presets:[['正交',[0,2,0]],['线性相关',[1.5,1.5,45]],['反向投影',[-2,1,0]]],
    scrub:(u,v)=>[[0,(u-.5)*10.2],[1,(.5-v)*7]],
    render:(x,y,t)=>{
      const a=Math.cos(rad(t)),b=Math.sin(rad(t))
      const s=x*a+y*b,u=s*a,v=s*b,perp=Math.hypot(x-u,y-v)
      const pair=(x:number,y:number)=>'('+fmt(near(x)?0:x,5)+', '+fmt(near(y)?0:y,5)+')'
      return {
        picture:<Plane height={302} xrange={[-5.1,5.1]} yrange={[-3.5,3.5]} xt={1} yt={1} label="投影分解，垂直分量从投影点连到原向量终点">{w=><>
          <Line w={w} a={[-7*a,-7*b]} b={[7*a,7*b]} color={mint} dash/>
          <Vector w={w} u={a} v={b}/>
          <text x={w.x(a)-2} y={w.y(b)+18} fill={mint}>u</text>
          <Vector w={w} u={u} v={v} color={blue}/>
          <Vector w={w} start={[u,v]} u={x} v={y} color={mint}/>
          <Vector w={w} u={x} v={y} color={gold}/>
          <Spot w={w} u={x} v={y} label="v" color={gold}/>
        </>}</Plane>,
        values:[['投影长度',near(s)?0:Math.abs(s),blue],['投影向量 p',pair(u,v),blue],['垂直分量 w',pair(x-u,y-v),mint],['内积 uᵀw',0]],
        why:r`取 $u=(\cos\theta,\sin\theta)^\mathsf{T}$，它的长度恰好是 1。沿它的有向分量是 `+fmt(near(s)?0:s)+'。从 v 中减去该方向上的投影，余下的部分与 u 正交。'+
          (near(perp)?'当前垂直分量为零，不能再单位化。做施密特正交化时，应先选线性无关的向量。':'把垂直分量再除以自身长度 '+fmt(perp,5)+'，就得到另一个单位向量。')
      }
    }
  },
  quad:{
    formula:r`Q=u^2+\lambda v^2,\quad \binom{u}{v}=\begin{pmatrix}\cos\theta&\sin\theta\\-\sin\theta&\cos\theta\end{pmatrix}\binom{x}{y}`,
    task:'旋转主轴，观察等高线和交叉项。把第二个特征值从正改为零、再改为负。',
    inputs:[['\\lambda','第二个特征值',-2,3,.1,.6],['\\theta','主轴旋转角（度）',-90,90,1,32]],
    presets:[['椭圆',[2,30]],['圆',[1,45]],['两条平行线',[0,15]],['双曲线',[-1,45]]],
    render:(k,t)=>{
      const a=Math.cos(rad(t)),b=Math.sin(rad(t)),xy=(u:number,v:number)=>[a*u-b*v,b*u+a*v]
      const e=(n:number)=>near(n)?'0':fmt(n,5)
      const branches=(sign:number,negative=false)=>arc(-5.5,5.5,380).map(z=>negative?xy(z,sign*Math.sqrt((1+z*z)/-k)):xy(sign*Math.sqrt(1-k*z*z),z))
      return {
        picture:<Plane height={308} xrange={[-4,4]} yrange={[-2.8,2.8]} xt={1} yt={1} label="主轴及二次型正负等高线">{w=><>
          <Poly w={w} points={[xy(-6,0),xy(6,0)]} color={blue} dash width={1.4}/>
          <Poly w={w} points={[xy(0,-6),xy(0,6)]} color={blue} dash width={1.4}/>
          {k>0?<Poly w={w} points={arc(0,2*PI,200).map(z=>xy(Math.cos(z),Math.sin(z)/Math.sqrt(k)))} fill/>:
          [1,-1].map(d=><g key={d}><Poly w={w} points={branches(d)}/>{k<0&&<Poly w={w} points={branches(d,true)} color={gold}/>}</g>)}
          <text x={w.x(a*2)} y={w.y(b*2)-7} fill={blue}>u</text><text x={w.x(-b*2)} y={w.y(a*2)-7} fill={blue}>v</text>
        </>}</Plane>,
        values:[['类型',k>0?'正定':k<0?'不定':'半正定'],['Q = 1',k>0?k===1?'圆':'椭圆':k<0?'双曲线':'平行线',mint],['Q = −1',k<0?'双曲线':'无实点',gold],['秩',k===0?1:2]],
        why:r`在原坐标里，$x^2,xy,y^2$ 的系数依次为 `+[e(a*a+k*b*b),e(2*a*b*(1-k)),e(b*b+k*a*a)].join('，')+'。矩阵的非对角元只取交叉项系数的一半。用正交变换转到主轴后，只剩下 1 和 '+k+' 两个平方项系数，旋转不会改变正负惯性指数。'
      }
    }
  }
}
