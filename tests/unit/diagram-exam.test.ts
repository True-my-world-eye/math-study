import {createElement,type ComponentType} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {arc} from '../../src/labs/common'
import {columns,dot,eigenCases,factors,matPow,multiply,rankCoords,rankTwo,recurrence,repeatedRoot,shift4} from '../../src/ui/demos/algebra'
import {ballPairs,deduct,estimator,factory,geometricMix,piece,switchBox,testErrors,uniformCut,waitTime} from '../../src/ui/demos/chance'
import {markets,purchaseMix} from '../../src/ui/demos/market'
import * as algebra from '../../src/ui/demos/Linear'
import * as counting from '../../src/ui/demos/Counting'
import * as stats from '../../src/ui/demos/Statistics'
import {PriceCurve,AveragePurchase} from '../../src/ui/demos/Economics'
import {hasDrawing} from '../../src/ui/demos/SolvedDiagram'

function mean(f:(t:number)=>number,n=12000){
  let total=0
  for(let i=0;i<n;i++)total+=f((i+.5)/n)
  return total/n
}

describe('线性代数逐项复核',()=>{
  it('从原题列重建矩阵，直接乘十次与降阶算法一致',()=>{
    const {G,H}=factors,A=multiply(G,H)
    expect(A).toEqual([[1,1,0,0],[0,-1,-1,1],[-1,0,1,-1],[-1,-2,-1,1]])
    expect(multiply(H,G)).toEqual([[1,-1],[0,1]])
    for(let n=1;n<=12;n++){
      const middle=[[1,1-n],[0,1]]
      expect(multiply(multiply(G,middle),H)).toEqual(matPow(A,n))
    }
    expect(matPow(A,10)).toEqual([[1,-8,-9,9],[0,-1,-1,1],[-1,9,10,-10],[-1,7,8,-8]])
    expect(multiply(rankTwo,rankCoords)).toEqual([[1,-1,3,0,-1],[-1,0,-2,-1,-1],[1,1,1,2,3]])
  })
  it('各特征向量独立且原式成立，实对称情形再验正交',()=>{
    for(const [id,{A,basis,roots}] of Object.entries(eigenCases)){
      const [[a,b,c],[d,e,f],[u,v,w]]=basis
      expect(a*(e*w-f*v)+b*(f*u-d*w)+c*(d*v-e*u),id).not.toBe(0)
      basis.forEach((vec,i)=>{
        const transformed=multiply(A,columns([vec])).flat()
        vec.forEach((x,j)=>expect(transformed[j]-roots[i]*x,id).toBeCloseTo(0,10))
        if(!id.includes('2023'))for(let j=0;j<i;j++)expect(dot(vec,basis[j]),id).toBe(0)
      })
    }
    for(const b of [1,3])for(const a of arc(-3,3,6)){
      const {B,rank}=repeatedRoot(a,b)
      const [x,y,z]=B
      expect(z[0]).toBe(1)
      expect(B.every(r=>r[2]===0)).toBe(true)
      expect(x[0]*y[1]-x[1]*y[0]).toBe(0)
      expect(rank).toBe(x[0]*z[1]===x[1]*z[0]?1:2)
    }
  })
  it('核对循环、常量方向与递推式',()=>{
    expect(multiply(shift4,[[1],[2],[3],[4]]).flat()).toEqual([4,1,2,3])
    for(const n of arc(1,8,7)){
      expect(matPow(shift4,n)).toEqual(matPow(shift4,n%4))
      expect(multiply(matPow(shift4,n),[[2],[2],[2],[2]]).flat()).toEqual([2,2,2,2])
      expect(multiply(matPow(recurrence,n),[[-1],[0],[2]]).flat()).toEqual([8+(-2)**n,-8+(-2)**(n+1),12])
    }
  })
})

describe('概率样本空间与统计模型',()=>{
  it('先限定条件再计数，同时检查有无放回',()=>{
    for(const r of [true,false])for(const c of [true,false]){
      const a=ballPairs(r,c)
      expect(a).toHaveLength(c?r?9:6:r?36:30)
      expect(a.filter(p=>p.i===1&&p.j===1)).toHaveLength(4)
      expect(a.some(p=>p.a===p.b)).toBe(r)
      expect(a.every(p=>p.i+p.j===2)).toBe(c)
      expect(new Set(a.map(p=>6*p.a+p.b)).size).toBe(a.length)
    }
    expect(switchBox(false).posterior[1]).toBeCloseTo(.75,12)
    expect(switchBox(false).total).toBeCloseTo(690/1421,12)
    expect(switchBox(true).total).toBeCloseTo(.5,12)
  })
  it('混合几何分布的尾概率、同厂抽样的额外方差',()=>{
    for(const n of [1,2,3,4]){
      for(const m of arc(0,10,10)){
        const v=geometricMix(m,n)
        expect(v.after).toBeCloseTo(v.posterior*2**-n+(1-v.posterior)*3**-n,12)
        if(m>0)expect(v.after).toBeGreaterThan(geometricMix(m-1,n).after)
        else expect(v.after).toBe(v.base)
      }
    }
    for(const p of [.01,.3,.5,.9])for(const q of [.1,.3,.6,.99]){
      const v=factory(p,q)
      const two=(p*p+q*q)/2,one=p*(1-p)+q*(1-q)
      expect(v.same).toBeCloseTo(one+4*two-(one+2*two)**2,12)
      expect(v.same-v.different).toBeCloseTo((p-q)**2/2,12)
    }
  })
  it('跨整点等候时间、折断木棒的对称点和梯形截线',()=>{
    expect(mean(x=>waitTime(60*x))).toBeCloseTo(35/3,8)
    expect(mean(x=>waitTime(60*x,true))).toBeCloseTo(10,8)
    expect([5,25,55].map(t=>waitTime(t))).toEqual([0,0,0])
    for(const t of arc(.01,1,60)){
      expect(piece(t).ratio).toBeCloseTo(piece(2-t).ratio,9)
      expect(piece(t).large+piece(t).small).toBe(2)
    }
    for(const h of [true,false]){
      expect(2*mean(t=>uniformCut(2*t,h).marginal)).toBeCloseTo(1,10)
      for(const x of [.5,1,1.5,1.99]){
        const v=uniformCut(x,h)
        expect(v.marginal*v.conditional).toBeCloseTo(1/3,10)
      }
    }
  })
  it('无偏估计、均方误差最小点与两类错误的方向',()=>{
    for(const n of arc(1,25,24)){
      const {best,unbiased}=estimator(n,1)
      expect(estimator(n,unbiased).bias).toBeCloseTo(0,12)
      const value=estimator(n,best).risk
      expect(value).toBeCloseTo((n+1)**-2,12)
      for(const c of [best-.01,best+.01,unbiased]){
        const mse=mean(x=>(c*x-1)**2*n*x**(n-1))
        expect(mse).toBeCloseTo(estimator(n,c).risk,7)
        expect(mse).toBeGreaterThan(value)
      }
    }
    expect(testErrors(11).alpha).toBeCloseTo(.02275013,6)
    expect(testErrors(11).beta).toBeCloseTo(.15865525,6)
    for(const c of arc(9.5,12,25)){
      expect(testErrors(c+.05).beta).toBeGreaterThan(testErrors(c).beta)
      expect(testErrors(c+.05).alpha).toBeLessThan(testErrors(c).alpha)
    }
  })
  it('泊松稀释后的质量与期望',()=>{
    expect(deduct(100).expected).toBe(50)
    expect(deduct(100).lambda).toBe(2)
    for(const d of arc(0,300,30)){
      const v=deduct(d),probs=arc(0,60,60).map(v.prob)
      expect(probs.reduce((a,b)=>a+b)).toBeCloseTo(1,9)
      expect(probs.reduce((sum,p,i)=>sum+p*i,0)).toBeCloseTo(v.lambda,9)
    }
  })
})

describe('经济应用和算例排版',()=>{
  it('用差商核对每条曲线的边际变化',()=>{
    for(const [id,{range:[a,b],f,rate,presets}] of Object.entries(markets)){
      expect(hasDrawing(id),id).toBe(true)
      const h=(b-a)*1e-6
      for(const x of [...arc(a,b,24).slice(1,-1),...presets.map(p=>p[0])]){
        if(rate(x)!==null&&x>a&&x<b)expect((f(x+h)-f(x-h))/(2*h),id).toBeCloseTo(rate(x)!,5)
      }
    }
    const q=markets['p3-2024-14']
    expect(q.f(20)).toBe(50);expect(q.rate(20)).toBeNull()
    expect(q.rate(20-1e-8)).toBeCloseTo(0,6)
    expect(q.rate(20+1e-8)).toBeCloseTo(-10,6)
    const profit=markets['p3-2015-17']
    expect(Math.max(...arc(0,40,160).map(profit.f))).toBe(-1400)
    expect(profit.rate(10)).toBe(0)
  })
  it('按份数加权买入均价与积分一致',()=>{
    for(const k of arc(-1,1,20)){
      const {rate,price,average}=purchaseMix(k)
      expect(mean(rate)).toBeCloseTo(1,9)
      expect(mean(x=>rate(x)*price(x))).toBeCloseTo(average,8)
    }
  })
  it('每个默认场景均可渲染',()=>{
    const check=(view:ComponentType<{id:string}>,id:string)=>{
      expect(hasDrawing(id),id).toBe(true)
      const html=renderToStaticMarkup(createElement(view,{id}))
      expect(html,id).toContain('demo-caption')
      expect(html,id).not.toMatch(/NaN|Infinity|undefined|katex-error/)
    }
    for(const id of Object.keys(eigenCases))check(algebra.Spectrum,id)
    for(const id of Object.keys(markets))check(PriceCurve,id)
    for(const [name,id] of Object.entries({FactorPower:'p1-2026-21',TwoColumns:'p3-2025-21',Repeated:'p2-2021-22',Cycle:'p1-2027-21',Recurrence:'p1-2024-21',
      Balls:'p3-2010-23',Lift:'p3-1997-20',Factory:'p3-2027-08',Memoryless:'p3-2026-10',Stick:'p1-2021-22',UpdatedBoxes:'p3-1987-46',
      Maximum:'p1-2024-22',Deductible:'p3-2025-22',UniformTrapezium:'p3-2027-10',Disk:'p1-2023-22',Rejection:'p1-2021-10',Empirical:'p3-1987-45',GeometricMLE:'p1-2027-22',AveragePurchase:'p3-2026-04'})){
      const cases:Record<string,ComponentType<{id:string}>>={...algebra,...stats,...counting,AveragePurchase}
      check(cases[name],id)
    }
    check(counting.Balls,'p1-2009-22')
    check(stats.Rejection,'p1-2025-10')
    check(stats.Empirical,'p3-2025-10')
  })
})
