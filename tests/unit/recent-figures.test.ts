import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {hasDrawing} from '../../src/ui/demos/SolvedDiagram'
import {hasConceptDemo} from '../../src/ui/ConceptDemo'
import * as recent21 from '../../src/ui/demos/Recent21'
import * as recent22 from '../../src/ui/demos/Recent22'
import * as recent23 from '../../src/ui/demos/Recent23'
import * as recent24 from '../../src/ui/demos/Recent24'
import * as recent25 from '../../src/ui/demos/Recent25'
import * as recent26 from '../../src/ui/demos/Recent26'
import * as recent27 from '../../src/ui/demos/Recent27'
import {alongRay,fourSlopes,iterate,splitArea,trialLimit} from '../../src/ui/demos/models25'
import {arcXY,corner,cubeUpper,density,exactPair,fullVolume,horn,partialSeries,rectMass,reduceSlope,stripMass,triplet} from '../../src/ui/demos/models26'
import {accumulate,capSlice,evenBowl,implicitRatio,insideArea,offsetDisk,rate,sameEnds,signGap,washer} from '../../src/ui/demos/models27'

import * as y21 from '../../src/ui/demos/models21'
import * as y22 from '../../src/ui/demos/models22'
import * as y23 from '../../src/ui/demos/models23'
import * as y24 from '../../src/ui/demos/models24'

const pi=Math.PI
function midpoint(f:(x:number)=>number,a=0,b=1,n=30000){
  const h=(b-a)/n
  let s=0
  for(let i=0;i<n;i++)s+=f(a+(i+.5)*h)
  return s*h
}
function d(f:(x:number)=>number,x:number,h=1e-5){return (f(x+h)-f(x-h))/(2*h)}

describe('按题号对照近七年解答题',()=>{
  it('三个卷种逐题关联，包含 3D、矩阵交互和概率演示',()=>{
    for(const y of [2021,2022,2023,2024,2025,2026,2027])for(const t of [1,2,3])for(let n=17;n<=22;n++){
      const id='p'+t+'-'+y+'-'+n
      expect(Number(hasDrawing(id))+Number(hasConceptDemo(id)),id).toBe(1)
    }
  })
  for(const [name,figure] of Object.entries({...recent21,...recent22,...recent23,...recent24,...recent25,...recent26,...recent27})){
    it(name+' 生成完整的图形、公式与操作说明',()=>{
      const html=renderToStaticMarkup(createElement(figure))
      expect(html).toContain('role="img"')
      expect(html).toContain('demo-controls')
      expect(html).not.toMatch(/NaN|Infinity|undefined|katex-error/)
    })
  }
})
describe('2025 · 对照原式和差商',()=>{
  it('分拆的三种面积还原为原分式的积分',()=>{
    const kernel=(x:number)=>1/(x**3-x*x+2)
    for(let i=0;i<=10;i++){
      const x=i/10,v=splitArea(x)
      expect(v.height).toBeCloseTo(kernel(x),11)
      expect(v.area).toBeCloseTo(midpoint(kernel,0,x),8)
    }
  })
  it('同一条射线的值相同，偏导数通过固定 y 的差商计算',()=>{
    for(const u of [.4,1,2.4])for(const y of [.2,1,1.2]){
      const v=alongRay(u,y)
      expect(v.g).toBe(alongRay(u,1).g)
      expect(v.gx).toBeCloseTo(d(x=>alongRay(x/y,y).g,v.x,1e-6),6)
    }
    expect(alongRay(1,1).gx).toBe(2)
  })
  it('割线的斜率、极限及四段次序一致',()=>{
    for(const h of [0,.05,.35,.55]){
      const nodes=[-.75-h,-.75,0,.75,.75+h]
      const slopes=fourSlopes(h)
      slopes.forEach((s,i)=>{
        const a=nodes[i],b=nodes[i+1]
        expect(s).toBeCloseTo(a===b?2*a:(b*b-a*a)/(b-a),10)
        if(i)expect(s).toBeGreaterThan(slopes[i-1])
      })
    }
  })
  it('逐次左乘 A 核验向量分量与非零条件',()=>{
    for(const c of [-.5,0,.5]){
      let s=1,t=1,u=1+c/2
      for(let i=0;i<=5;i++){
        expect(iterate(c,i)).toEqual({s,t,u})
        expect(2*u-s-t).toBe(c)
        ;[s,t,u]=[-t+2*u,-s+2*u,-s-t+3*u]
      }
    }
  })
  it('从两侧趋近，只有斜率 5 得到目标极限',()=>{
    for(const m of [3,4,5,6,7]){
      expect(trialLimit(m,0)===-3).toBe(m===5)
      for(const h of [1e-6,-1e-6])expect(trialLimit(m,h)).toBeCloseTo(2-m,5)
    }
  })
})
describe('2026 · 对照初值、辅助函数与定积分',()=>{
  it('微分方程及两个初值满足混合偏导约束',()=>{
    const f=(x:number)=>exactPair(x).f
    expect(f(1)).toBe(1)
    expect(d(f,1)).toBeCloseTo(-1,9)
    for(const x of [.5,1,1.75,2.4]){
      const v=exactPair(x)
      expect(v.k-v.h).toBeCloseTo(-1,11)
      expect(d(t=>d(f,t,1e-4),x,1e-4)).toBeCloseTo(x*v.k,5)
    }
  })
  it('从 A 正向走到 B，在原弧上直接积分，不借助补弦后的结果',()=>{
    const sum=midpoint(t=>{
      const [x,y]=arcXY(t)
      const dx=-pi*Math.sqrt(3)*y,dy=pi*x/Math.sqrt(3)
      return (Math.exp(x*x)*Math.sin(x)-2*x*y)*dx+(6*x-x*x-y*Math.cos(y)**4)*dy
    })
    for(const p of arcXY(0))expect(p).toBeCloseTo(-.5,11)
    for(const p of arcXY(1))expect(p).toBeCloseTo(.5,11)
    expect(sum).toBeCloseTo(pi*Math.sqrt(3)-.25,7)
  })
  it('例子确有三个零点、两个驻点和内部二阶导数零点',()=>{
    expect(midpoint(x=>triplet(x).f,-1,1)).toBeCloseTo(0,8)
    expect(midpoint(x=>triplet(x).f)).toBeCloseTo(.5,8)
    for(const x of [-1,0,1])expect(triplet(x).F).toBe(0)
    for(const x of [-corner,corner])expect(triplet(x).first).toBeCloseTo(0,10)
    expect(triplet(0).second).toBe(0)
  })
  it('变上限积分核验负向、零点及正向的导数',()=>{
    for(const x of [-1,-.7,0,.7,1]){
      const c=cubeUpper(x)
      expect(x*c.f).toBeCloseTo(midpoint(t=>1+t,0,x**3),10)
      expect(c.derivative).toBeCloseTo(d(t=>cubeUpper(t).f,x),8)
    }
  })
  it('圆锥拼接处半径连续，体积等于截面积积分和余项之和',()=>{
    expect(horn(corner).r).toBeCloseTo(.75,12)
    for(const x of [0,.2,corner,1,3.6]){
      expect(horn(x).v).toBeCloseTo(midpoint(t=>pi*(t<corner?3*Math.sqrt(3)*t/4:1/(1+t*t))**2,0,x),7)
      expect(horn(x).left).toBeGreaterThan(0)
    }
    const extra=midpoint(u=>pi*u*u/(1+u*u)**2,0,1/3.6)
    expect(horn(3.6).v+extra).toBeCloseTo(fullVolume,8)
  })
  it('原方程的初值与降阶后的斜率一致',()=>{
    expect(reduceSlope(3).y).toBe(.5)
    for(const x of [2.2,3,5,6]){
      expect(d(t=>reduceSlope(t).y,x)).toBeCloseTo(reduceSlope(x).p,6)
      expect(x*x/reduceSlope(x).p).toBeCloseTo(reduceSlope(x).z,11)
    }
  })
  it('逐项加总与幂级数部分和相同，误差符号保留',()=>{
    for(const x of [-1.5,0,.75,1.5])for(const n of [1,5,28]){
      let s=0
      for(let i=1;i<=n;i++)s+=(i+1)*x**i/2**(i+2)
      const v=partialSeries(x,n)
      expect(v.sum).toBeCloseTo(s,11)
      expect(v.sum+v.error).toBeCloseTo(v.target,11)
    }
  })
  it('截面密度和累计质量分别用独立定积分验证',()=>{
    for(const x of [0,.25,.4,1]){
      expect(midpoint(y=>density(x,y))).toBeCloseTo(stripMass(x),8)
      expect(midpoint(t=>stripMass(t),0,x)).toBeCloseTo(rectMass(x),8)
    }
  })
})
describe('2027 · 按回忆版条件核验',()=>{
  it('半正定不代表极值，按参数比较原点两侧差值',()=>{
    for(const x of [.05,.35,.55,-.55]){
      for(const a of [-1,0,1]){
        expect(signGap(a,0,x)).toBeGreaterThan(0)
        expect(signGap(a,x,0)>0).toBe(a<=0)
        expect(signGap(a,0,0)).toBe(0)
      }
    }
  })
  it('体积分和两处补面不能混用半圆与直径',()=>{
    expect(midpoint(y=>capSlice(y).section)).toBeCloseTo(pi/3,8)
    expect(midpoint(y=>capSlice(y).weighted)).toBeCloseTo(pi/8,8)
    expect(midpoint(y=>capSlice(y).top)).toBeCloseTo(2/3,6)
  })
  it('同号端点与 H 的零点满足两次中值定理的条件',()=>{
    const f=(x:number)=>sameEnds(x)
    expect(f(0).f).toBeCloseTo(f(1).f,12)
    expect(f(0).d*f(1).d).toBeGreaterThan(0)
    for(const x of [0,.5])expect(f(x).h).toBeCloseTo(0,12)
    expect(d(x=>f(x).h,1/3)).toBeCloseTo(0,8)
  })
  it('隐函数回代和双侧的极限',()=>{
    for(let k=-18;k<=18;k++){
      const x=1+k/100,v=implicitRatio(x),y=v.y
      expect(2*x*x+x*y*y+y**3+2*y).toBeCloseTo(0,12)
      expect(Number.isFinite(v.quotient)).toBe(true)
    }
    for(const x of [1-1e-6,1,1+1e-6])expect(implicitRatio(x).quotient).toBeCloseTo(3/8,5)
  })
  it('导数和定积分的上下界对整段成立',()=>{
    for(let k=0;k<=100;k++){
      const x=k/100,v=accumulate(x)
      expect(v).toBeCloseTo(1+midpoint(rate,0,x,8000),7)
      expect(v).toBeGreaterThanOrEqual(1+2*x)
      expect(v).toBeLessThanOrEqual(Math.exp(2*x))
    }
  })
  it('偶函数在截取区间内的导数和负面积',()=>{
    for(const x of [-2,-.5,0,1.2,1.9]){
      expect(d(evenBowl,x)).toBeCloseTo(x*Math.abs(Math.cos(x)),7)
      expect(evenBowl(-x)).toBeCloseTo(evenBowl(x),10)
    }
    expect(-midpoint(evenBowl,-pi/2,pi/2)).toBeCloseTo(insideArea(pi/2),7)
    expect(insideArea(pi/2)).toBeCloseTo(pi*pi/2-4,9)
  })
  it('第一象限挖去半圆，第二象限积分从零开始',()=>{
    expect(offsetDisk(2).inner).toBe(0)
    expect(midpoint(t=>offsetDisk(t).radial,0,3*pi/4)).toBeCloseTo(Math.SQRT1_2,8)
  })
  it('旋转体体积直接累积圆环截面',()=>{
    for(const t of [pi/2,2,2.6,pi]){
      expect(washer(t).area).toBeCloseTo(midpoint(x=>-Math.cos(x),pi/2,t),8)
      expect(washer(t).volume).toBeCloseTo(midpoint(x=>pi*(x*x-(x+Math.cos(x))**2),pi/2,t),7)
    }
  })
})

describe('2021 · 对照分段定义与几何约束',()=>{
  it('两项重组的值符合原积分，跳跃量同时抵消',()=>{
    for(const x of [-.6,-.1,-.01,.01,.25,.6]){
      const value=(1+midpoint(t=>Math.exp(t*t),0,x))/Math.expm1(x)-1/Math.sin(x)
      expect(y21.remainders(x).sum).toBeCloseTo(value,8)
    }
    const limit=(Math.E+1/Math.E)/2
    for(const s of [-1,1]){
      expect(y21.branch(y21.jumpA,0,s)).toBeCloseTo(limit,12)
      expect(y21.branch(y21.jumpA,1e-7*s,s)).toBeCloseTo(limit,5)
      expect(y21.remainders(1e-7*s).sum).toBeCloseTo(.5,6)
    }
  })
  it('两列级数逐项相加，左右端点分别与极限对照',()=>{
    for(const x of [-1,-.4,0,.5,1]){
      const r=y21.splitSeries(x,30)
      expect(r.power).toBeCloseTo(Array.from({length:30},(_,i)=>x**(i+2)/((i+1)*(i+2))).reduce((a,b)=>a+b),11)
      if(x>0)expect(r.geometric).toBeCloseTo(-Math.expm1(-30*x)/Math.expm1(x),10)
      if(Math.abs(x)<1)expect(r.power).toBeCloseTo(r.exact,9)
    }
    expect(y21.splitSeries(1,30).power).toBeCloseTo(30/31,12)
    expect(y21.splitSeries(-1,30).exact).toBeCloseTo(2*Math.LN2-1,12)
  })
  it('绝对值的三段二阶导数与两支函数的谷底',()=>{
    for(const x of [-4,-1.5,-.5,.5,2.5]){
      const f=(t:number)=>y21.rational(t).value
      expect(d(t=>d(f,t,1e-4),x,1e-4)).toBeCloseTo(y21.rational(x).second!,4)
    }
    expect(y21.rational(0).second).toBeNull()
    for(const x of [-1,.5]){
      const base=y21.valleySide(x,0)
      for(const h of [-.01,.01]){
        expect(y21.valleySide(x+h,0)).toBeGreaterThan(base)
        expect(y21.valleySide(x,h)).toBeGreaterThan(base)
      }
    }
  })
  it('投影得到的每个点都满足两条原曲面方程',()=>{
    for(let i=0;i<=180;i++){
      const {x,y,z}=y21.nearest(i*pi/180)
      expect(x*x+2*y*y-z).toBeCloseTo(6,9)
      expect(4*x+2*y+z).toBeCloseTo(30,9)
      expect(Math.abs(z-39)).toBeLessThanOrEqual(27.0000001)
    }
    expect(y21.nearest(pi).z).toBeCloseTo(66,10)
  })
  it('由弧长微元核对曲面面积与法线截距的极小值',()=>{
    const speed=(x:number)=>Math.hypot(1,d(t=>y21.surface(t).radius,x))
    expect(midpoint(speed,4,9,3000)).toBeCloseTo(y21.surface(9).length,6)
    expect(midpoint(x=>2*pi*y21.surface(x).radius*speed(x),4,9,12000)).toBeCloseTo(425*pi/9,6)
    expect(y21.surface(4).area).toBeCloseTo(0,11)
    expect(y21.surface(9).area).toBeCloseTo(425*pi/9,10)
    for(let n=70;n<=150;n++){
      const x=n/100,q=y21.normal(x)
      expect(x*2*x**5-6*q.y).toBeCloseTo(-6,10)
      expect(q.m*2*x**5).toBeCloseTo(-1,10)
      expect(q.intercept).toBeGreaterThanOrEqual(11/6-1e-10)
    }
  })
  it('换序核对扇形、圆盘和双纽线叶片的积分',()=>{
    for(const x of [.01,.3,.87,1]){
      const q=y21.angular(x,pi/4)
      expect(midpoint(t=>y21.angular(x,t).weight,0,pi/4)).toBeCloseTo(q.inside,7)
      expect(midpoint(t=>y21.angular(t,pi/4).inside,0,x)).toBeCloseTo(q.area,7)
    }
    expect(y21.angular(1,pi/4).area).toBeCloseTo((Math.E-1)**2/8,10)
    for(const x of [0,1.5,2,3]){
      expect(midpoint(r=>2*pi*r*(4-r*r),0,x)).toBeCloseTo(y21.disk(x).value,6)
      expect(y21.disk(x).value).toBeLessThanOrEqual(8*pi)
    }
    expect(midpoint(t=>y21.leaf(t).height,0,pi/4)).toBeCloseTo(1/48,9)
    expect(y21.leaf(pi/4)).toMatchObject({r:0,value:1/48})
  })
  it('沿 v 与垂直子空间，正定平方根有不同伸缩比例',()=>{
    const v=[1,1,-1].map(k=>k/Math.sqrt(3)),w=[Math.SQRT1_2,-Math.SQRT1_2,0]
    const C=[[5,-1,1],[-1,5,1],[1,1,5]]
    for(const a of [0,.3,1,pi/2]){
      let x=v.map((q,i)=>Math.cos(a)*q+Math.sin(a)*w[i])
      for(let j=0;j<=2;j++){
        const p=y21.action(Math.cos(a),Math.sin(a),j)
        expect(Math.hypot(...x)).toBeCloseTo(p.norm,10)
        x=C.map(row=>row.reduce((s,q,i)=>s+q*x[i],0)/3)
      }
    }
  })
})
describe('2022 · 导数、构造例与概率模型',()=>{
  it('曲线回代微分方程，核对弧长与渐近线',()=>{
    for(const x of [.25,1,Math.E,6,25]){
      expect(d(t=>y22.decays(t).y,x)+y22.decays(x).y/(2*Math.sqrt(x))).toBeCloseTo(2+Math.sqrt(x),7)
      expect(2*x*d(t=>y22.arcLength(t).height,x)-4*y22.arcLength(x).height).toBeCloseTo(2*Math.log(x)-1,7)
    }
    expect(y22.decays(0).y).toBeCloseTo(Math.E,10)
    expect(y22.decays(1).y).toBe(3)
    expect(y22.decays(900).tail).toBeLessThan(1e-10)
    expect(midpoint(t=>Math.hypot(1,y22.arcLength(t).slope),1,Math.E)).toBeCloseTo(y22.arcLength(Math.E).distance,8)
  })
  it('两种小增量与三类截面比值',()=>{
    for(const m of [-2,-1,0]){
      for(const x of [.05,.25,.8]){
        const f=(u:number)=>m*(u-1)
        expect(y22.smallStep(x,m).limit).toBeCloseTo((f(Math.exp(x*x))-3*f(1+Math.sin(x)**2))/(x*x),9)
      }
      expect(y22.smallStep(1e-6,m).limit).toBeCloseTo(-2*m,8)
    }
    for(const c of [-1,0,1])for(const h of [.01,.5,1]){
      const v=y22.meanValue(c,h)
      expect(midpoint(v.f,-h,h)/(2*h)).toBeCloseTo(v.average,8)
      expect(v.average/h**2).toBeCloseTo(v.ratio,10)
    }
  })
  it('鞍点沿两个方向符号相反，梯度差符合原方程',()=>{
    for(const h of [-.6,-.05,.05,.6]){
      expect(y22.sections(h).along).toBeLessThan(0)
      expect(y22.sections(h).across).toBeGreaterThan(0)
      expect(d(t=>y22.saddleValue(1+h+t,1-h-t),0)).toBeCloseTo(4*h*Math.exp(-2),8)
    }
  })
  it('两串幂级数在 x=0 和端点取值正确，部分和还原原式',()=>{
    for(const x of [-1,-.4,0,.8,1]){
      let sum=0
      for(let j=0;j<40;j++)sum+=((-4)**j+1)*x**(2*j)/(4**j*(2*j+1))
      const v=y22.oddSeries(x,40)
      expect(v.total).toBeCloseTo(sum,11)
      if(Math.abs(x)===1)expect(v.target).toBeCloseTo(pi/4+Math.log(3),10)
      if(x===0)expect(v.target).toBe(2)
    }
  })
  it('秩一二次型直接双重求和',()=>{
    for(const x of [[1,-2,1],[0,1,3],[-2,-2,2]] as const){
      let sum=0
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)sum+=(i+1)*(j+1)*x[i]*x[j]
      expect(y22.squareValue(x[0],x[1],x[2]).f).toBe(sum)
    }
  })
  it('直接把五个密度相乘，验证最大似然位置及相对值',()=>{
    for(let y=2;y<=16;y++){
      const f=(a:number)=>[1,2,3,4,y].map((x,i)=>{const m=i<3?a:2*a;return Math.exp(-x/m)/m}).reduce((a,b)=>a*b)
      const best=(8+y/2)/5
      expect(y22.expEstimate(best,y).ratio).toBe(1)
      for(const t of [.4,1,2,3,4,6]){
        const p=y22.expEstimate(t,y)
        expect(p.ratio).toBeCloseTo(f(t)/f(best),10)
        expect(p.ratio).toBeLessThanOrEqual(1+1e-12)
      }
    }
  })
})

describe('2023 · 图解的数值、端点和约束',()=>{
  it('切点的纵截距、原函数积分及轴截三角形的最小面积',()=>{
    for(let i=0;i<=215;i++){
      const x=Math.exp(i/100),q=y23.contact(x)
      expect(q.y-q.m*x).toBeCloseTo(x,10)
      if(i>100){
        expect(q.m*q.stop!+x).toBeCloseTo(0,10)
        expect(q.triangle!).toBeGreaterThanOrEqual(Math.exp(3)-1e-10)
      }
      expect(q.total).toBeLessThanOrEqual((Math.exp(4)-5)/4+1e-10)
    }
    expect(midpoint(x=>y23.contact(x).y,1,Math.E**2)).toBeCloseTo(y23.contact(Math.E**2).total,7)
  })
  it('原点的隐函数分支满足原方程，二阶差商趋于负二',()=>{
    for(let i=-31;i<=31;i++){
      const x=i/100,y=y23.nearZero(x)
      expect(Math.exp(x)+y*y+y-Math.log1p(x)*Math.cos(y)-1).toBeCloseTo(0,9)
      expect(y).toBeLessThanOrEqual(0)
    }
    expect(d(t=>d(y23.nearZero,t),0)).toBeCloseTo(-2,5)
  })
  it('两个二元函数的纵向最低值由原式验证',()=>{
    for(let i=0;i<=12;i++){
      const x=i/12,p=y23.valley(x)
      expect((p.mid-p.p)*(p.mid-p.q)).toBeCloseTo(p.least,10)
      expect(p.least).toBeGreaterThanOrEqual(-4/729-1e-12)
    }
    for(const y of [-pi,-.2,0,.9,pi]){
      const p=y23.bottom(y)
      expect(p.x*Math.exp(Math.cos(y))+p.x**2/2).toBeCloseTo(p.minimum,11)
      expect(p.minimum).toBeGreaterThanOrEqual(-(Math.E**2)/2-1e-12)
    }
  })
  it('反常积分用倒数换元复核两种余量',()=>{
    for(const x of [1,2.3,8]){
      const p=y23.farStrip(x)
      expect(midpoint(t=>1/Math.hypot(1,t),0,1/x)).toBeCloseTo(p.leftArea,8)
      expect(midpoint(t=>pi*t*t/(1+t*t),0,1/x)).toBeCloseTo(p.leftVolume,8)
      expect(p.volume+p.leftVolume).toBeCloseTo(pi*(1-pi/4),9)
    }
  })
  it('中值定理示例对任一极值点位置都成立',()=>{
    for(let i=-9;i<=9;i++){
      const c=i/10,q=y23.around(c)
      expect(q.sum).toBeCloseTo(2,11)
      expect(d(q.f,c)).toBeCloseTo(0,8)
      expect(q.requirement).toBeLessThanOrEqual(2)
    }
  })
  it('每个极角的两条半径落在相应椭圆上，角积分可核对',()=>{
    for(let i=0;i<=60;i++){
      const t=i*pi/180,q=y23.ellipseRadius(t)
      for(const [j,r] of [q.inner,q.outer].entries()){
        const x=r*Math.cos(t),y=r*Math.sin(t)
        expect(x*x+y*y-x*y).toBeCloseTo(j+1,11)
      }
    }
    expect(midpoint(t=>y23.ellipseRadius(t).kernel,0,pi/3)).toBeCloseTo(pi*Math.LN2/(8*Math.sqrt(3)),8)
  })
  it('可逆合同变换保持二次型而不总保持长度',()=>{
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const p=y23.congruent(i/2,j/2)
      expect(p.f).toBe(p.g)
    }
    expect(y23.congruent(1,0).xLen).not.toBe(y23.congruent(1,0).yLen)
  })
  it('截断质量和截断一阶矩与原密度的积分相符',()=>{
    for(const m of [.2,1,2]){
      const q=y23.heavyTail(m)
      expect(midpoint(t=>1/(1+t)**2,0,q.limit)).toBeCloseTo(q.mass,7)
      expect(midpoint(t=>t/(1+t)**2,0,q.limit)).toBeCloseTo(q.moment,7)
    }
    expect(y23.heavyTail(8).moment).toBeGreaterThan(7)
  })
})
describe('2024 · 换元、插值、变限积分和线性方程组',()=>{
  it('坐标满足两条边界，交换变元后反对称项抵消',()=>{
    for(const u of [1/3,5/3,3]){
      for(let i=0;i<=10;i++){
        const p=y24.productArc(u,i/10),q=y24.productArc(u,1-i/10)
        expect(p.x*p.y).toBeCloseTo(u,11)
        expect(p.x).toBeCloseTo(q.y,11)
        expect(p.y/p.x).toBeCloseTo(p.v,11)
      }
      expect(midpoint(v=>(u-1/3)/(2*v),1/3,3)).toBeCloseTo(y24.productArc(u,.4).area,7)
    }
  })
  it('在投影三角形网格上独立比较截线端点和中点',()=>{
    for(let k=0;k<=30;k++){
      const s=k/10,r=y24.triangleRange(s)
      for(let j=0;j<=80;j++){
        const x=s*j/80,y=s-x,z=x**3+y**3-(x+y)**2+3
        expect(z+1e-10).toBeGreaterThanOrEqual(r.low)
        expect(z-1e-10).toBeLessThanOrEqual(r.high)
      }
    }
    expect(y24.triangleRange(8/3).low).toBeCloseTo(17/27,10)
    expect(y24.triangleRange(3).high).toBe(21)
  })
  it('弧形面积换元前后相同，端点平方根使用正弦代换交叉核验',()=>{
    for(const x of [1,1.4,1.9,2]){
      const v=y24.rootArea(x)
      expect(midpoint(t=>y24.rootKernel(2*Math.sin(t))*2*Math.cos(t),pi/6,Math.asin(x/2))).toBeCloseTo(v,7)
      expect(midpoint(t=>y24.shiftKernel(t*t)*2*t,Math.sqrt(4-x*x),Math.sqrt(3))).toBeCloseTo(v,7)
    }
    expect(y24.rootArea(2)).toBeCloseTo(22*Math.sqrt(3)/5,10)
  })
  it('隐式方程回代，两条截线的二阶差商收敛',()=>{
    for(let j=-57;j<=57;j++){
      const y=j/100,z=y24.fixedX(y)
      expect(z+1-y*Math.log1p(z*z)).toBeCloseTo(0,10)
    }
    const q=y24.curvature(.0005)
    expect(q.xx+q.yy).toBeCloseTo(-1-2*Math.LN2,5)
  })
  it('插值例子满足端点斜率条件和二阶导数界，包络面积为十二分之一',()=>{
    const f=(x:number)=>y24.chord(x).f
    expect(d(f,0)).toBeCloseTo(d(f,1),8)
    for(let i=0;i<=100;i++){
      const x=i/100,p=y24.chord(x)
      expect(p.f-p.line).toBeCloseTo(p.gap,11)
      expect(p.gap).toBeLessThanOrEqual(p.bound+1e-12)
      expect(Math.abs(d(s=>d(f,s,1e-4),x,1e-4))).toBeLessThan(1.000001)
    }
    expect(midpoint(x=>y24.chord(x).bound)).toBeCloseTo(1/12,8)
  })
  it('比较两个移动边界，体积和面积共享极值时刻',()=>{
    for(const flag of [true,false]){
      const scale=flag?pi:1
      for(const t of [.05,.31,Math.LN2,1,1.37]){
        const v=y24.moving(t,flag)
        expect(d(x=>y24.moving(x,flag).amount,t)).toBeCloseTo(v.d,7)
        expect(midpoint(x=>scale*x*Math.exp(-2*x),t,2*t)).toBeCloseTo(v.amount,8)
        if(t!==Math.LN2)expect(Math.sign(v.d)).toBe(Math.sign(Math.LN2-t))
      }
      expect(y24.moving(Math.LN2,flag).amount).toBeCloseTo(scale*(4*Math.LN2+3)/64,11)
    }
  })
  it('换元后回代两个坐标和原偏微分算子',()=>{
    const g=(x:number,y:number)=>y24.variables(2*x+y,3*x-y).f
    for(const u of [0,.7,2])for(const v of [0,1.5,2]){
      const {x,y}=y24.variables(u,v)
      expect(2*x+y).toBeCloseTo(u,10)
      expect(3*x-y).toBeCloseTo(v,10)
      const dg=(x:number,y:number)=>d(t=>g(x+t,y-2*t),0,.0001)
      expect(d(t=>dg(x+t,y+3*t),0,.0001)).toBeCloseTo(1,5)
    }
  })
  it('将两自由参数代回 A 和 B 的每一行',()=>{
    for(const a of [0,1,2])for(const t of [-1,0,.6])for(const s of [-.6,0,.4]){
      const {x:[p,q,r,u],aOk,bOk}=y24.extraFree(a,t,s)
      const match=(row:number[])=>row.every(v=>Math.abs(v)<1e-9)
      expect(match([p-q-u,p+q+3*u-2,2*p+q+2*r+6*u-3])).toBe(aOk)
      expect(match([p+r+2*u-1,p-q+a*r+(a-1)*u,2*p-3*q+2*r-2*u+1])).toBe(bOk)
    }
  })
})
