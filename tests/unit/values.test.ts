import {expect,it} from 'vitest'
import {independent} from '../../src/core/library'
import {numberValue,compileFunction} from '../../src/core/numeric'

const {PI:p,E:e,sqrt,atan,tan,exp,log,cos}=Math
// 只看每个知识点的填空题题干，另算参考值，避免用题库答案生成断言。
const values:Record<string,number>={
  domain:2*sqrt(4),compose:3**2+1,'elementary-function':atan(tan(3*p/4)),parity:2*4-1,period:2*p/2,
  'limit-def':3/2,'limit-sides':-1,'limit-rules':(9-2)/(3+2),squeeze:0,recurrence:3,'small-order':2,
  equivalent:3**2/2/2,'trig-limit':1/2,'power-limit':exp(3),rationalize:6/2,hospital:0,
  'taylor-limit':-1/2,continuity:4,discontinuity:1,ivt:1,
  derivative:4*(3+1),differentiable:1,'join-diff':1-3,tangent:-1,differential:2+.04/4,
  'derivative-rules':2*log(2)+1/log(2),chain:1,'inverse-derivative':1/(3*1**2+1),implicit:-3/4,
  parametric:2,'log-diff':0,higher:120/6,coefficient:720/3,
  fermat:2,rolle:4,lagrange:sqrt(27/3/3),cauchy:2*(8-1)/(3*(4-1)),'taylor-bound':.1**4/24,
  monotone:2*sqrt(12/3),extrema:1-4+5,concavity:2,asymptote:0,sketch:2,roots:1,inequality:log(1)-1,
  optimization:(20/4)**2,curvature:1/4,
  primitive:4+8-1,'primitive-exists':1,'integral-table':atan(1),substitute:log(2)/2,'substitute-two':p/4,parts:1,
  'cyclic-parts':1-1/3,rational:log(2)-log(3)+log(2),'trig-integral':p/2/8,radical:2-2*log(2),
  riemann:1/3,newton:(1+4)/2,'integral-bound':3*(2**3/3),'mean-integral':2/p,'variable-limit':2-1,
  symmetry:p,'def-change':log(3)-log(2),'integral-parts':atan(1)-.5,improper:.5,singular:1/(1-2/3),
  'comparison-integral':1,'integral-equation':.5,
  area:2*(4*2-8/3),'polar-area':p*(9-1)/4,volume:3*p*(4-1),shell:2*p/4,arc:2*p/2,
  'surface-area':p*sqrt(2),section:2*(1-1/3),work:8+4,pressure:10*2*(9-1)/2,centroid:2/3,
  separate:3*e,homogeneous:2*e,'linear-ode':1-exp(-log(2)),'order-reduce':1+2+1,superposition:9-6,
  characteristic:cos(p),'nth-order':1,particular:.5,'ode-model':80/2**3,bernoulli:1/(1-.5),
  'exact-ode':1+1+1,'euler-ode':sqrt(4),
  'multi-domain':sqrt(25-9),'multi-limit':0,partial:2**2,total:4-4,'multi-chain':4+8,mixed:1,
  'implicit-multi':2/(1+1),'implicit-system':(1+2)/2,hessian:-1-2*4,'lagrange-mult':.5,
  'closed-region':(6/2)**2,gradient:(3*4-4*3)/5,'taylor-two':-(2**2)/2,
  double:3*p*4,'double-mean':4/2,cartesian:.5/3,order:(e-1)/2,polar:2*p/4,'double-sym':p/4,'double-improper':p/4,
  series:1,geometric:(1/9)/(1-1/3),'series-compare':3,'ratio-root':.5,alternating:1/20,'function-series':1/(1-.5),
  radius:sqrt(9),'power-sum':.5/(1-.5)**2,maclaurin:2**4/24,'binomial-series':.5*(-.5)/2*4,
  'taylor-series':0,fourier:6,dirichlet:(0+2*p)/2,
  'dot-space':6-2,cross:2*3*4/6,plane:1-2+6,'line-relations':1/(sqrt(2)**2),distance:6/3,quadrics:sqrt(4+1+4),
  'surface-types':2,projection:sqrt(9-1),'tangent-plane':3-2-4,
  triple:3/2,cylindrical:2*2*p/4,'line-one':p,'line-two':2*p,green:2*2*3,potential:1*2,'surface-one':4*p*4,
  flux:p,oriented:4*p,gauss:2-1+1,stokes:p*4,field:2+1+2,inertia:1/3,
  marginal:20-2*4,elasticity:3*10/90,surplus:4*(10-6)/2,'economic-ode':12/4,difference:3*8-1,'difference-force':4*5/2,
  'det-sign':120,'det-row':(-2)**4*(-2),'det-linear':(-2)*(-2),cofactor:0,'det-product':0,
  vandermonde:1*2*3*1*2*1,'det-recursive':5,
  'mat-multiply':6-4,symmetric:0,'mat-power':2*20,inverse:-2/(3-2),adjoint:2**3*(-3)**2,elementary:4,
  rank:2,'rank-one':2-3+2,'rank-product':5+4-6,block:2+3,
  span:(5+1)/2,independent:6/2,'max-independent':2,'equivalent-group':3,'inner-product':(6-2)/2,
  schmidt:3/5,orthogonal:sqrt(4+9+36),'vector-space':4-1,transition:(4-2)/2,
  cramer:10/(-4),'system-rank':5-3,'null-basis':4,'particular-system':-3,'parameter-system':2,
  'system-from-solutions':1+6,'common-solutions':4-3,
  eigen:3-1,trace:2*3*(8-2-3),'eigen-transform':-12/3,similarity:3,diagonalize:4-3,
  'eigen-power':2*3**3,reconstruct:5-2,spectral:4-1,
  'quadratic-matrix':1,congruence:4-3,'complete-square':5-2*4,'orth-form':4*(-3),'quadratic-extrema':5-2,
  positive:3**2+1,gram:4-2,
  event:1-.85,'event-count':3*(.2-.1),classical:4/10,'geometric-prob':.5,conditional:2/4,bayes:(2/3+1/4)/2,
  'independent-event':1-.5**3,cdf:.8-.3,pmf:(1-1/3)*3,density:3,binomial:20*.3*.7,'geometric-dist':1/.2,
  hypergeom:5*8/20,poisson:2*2,'uniform-dist':(3+3)**2/12,exponential:4**2,normal:.5,'transform-dist':1/e,
  'joint-cdf':.8-.3-.4+.1,'joint-table':1-.6-.5+.2,'marginal-density':2/2**2,'uniform-region':2/(3*2),
  'conditional-dist':.12/.4,'variable-independence':.6*.5,'bivariate-normal':-.5*sqrt(4*9),convolution:1/e,
  'extreme-dist':.6**2,'ratio-dist':.5*.5,expectation:10/10,moments:0,'joint-moments':1/3/2,variance:14-9,
  covariance:8-2*3,correlation:3/sqrt(9*4),
  chebyshev:1-9/6**2,lln:2*4-1,clt:sqrt(16/64),'laplace-clt':sqrt(100*.5*.5),
  sample:(1+1)/2,empirical:4/10,'chi-square':2*7,'student-t':16-1,'f-dist':1-.025,quantile:.9-.1,sampling:9/9,
  'mom-estimate':1/5,mle:(2+3+7)/3,'mle-boundary':5,estimator:4/3,'ci-mean':1.96*5/sqrt(100),
  'ci-difference':(4*4+8*7)/(5+9-2),'ci-variance':30/5,'test-errors':1-.18,'test-mean':(12-10)/4*sqrt(16),
  'test-two':(9-7)/sqrt(2*8/16),'test-variance':10*6/4,
}
it('逐题复算 256 道基础填空题的数值结果',()=>{
  const fills=independent.questions.filter(q=>q.kind==='fill')
  expect(fills.length).toBe(256)
  expect(new Set(fills.map(q=>q.topic))).toEqual(new Set(Object.keys(values)))
  const errors=fills.flatMap(q=>{
    const expected=values[q.topic],recorded=numberValue(q.answer??'')
    return recorded===undefined||Math.abs(recorded-expected)>1e-10*Math.max(1,Math.abs(expected))?[{id:q.id,expected,recorded,answer:q.answer}]:[]
  })
  expect(errors).toEqual([])
})

// 数值型单选题须同时满足选项互异、唯一匹配、打乱后答案字母仍指向该值。
const choiceValues:Record<string,number>={
  'elementary-function':2*p-4*p/3,'trig-limit':5/2,'power-limit':exp(-2*3),rationalize:-1,
  derivative:-2*3,tangent:-1/2,differential:3*2**2*.01,'derivative-rules':1-1,'inverse-derivative':1/4,
  implicit:-(2+1)/(1+2),coefficient:-24/2,rolle:4/2,cauchy:(9-1)/(3-1)/2,roots:2,optimization:1+2,
  curvature:1/sqrt(9),rational:1/2,radical:2*3,riemann:log(2), 'mean-integral':3**3/3/3,
  symmetry:0,'integral-parts':3-1,area:1/2-1/3,'polar-area':2**2*p/3/2,volume:p/3,arc:2*sqrt(1+3**2),
  'surface-area':2*p*2*3,section:3**3/3,centroid:(2+8)/2,'ode-model':10,'lagrange-mult':4**2/2,
  'closed-region':1+4,gradient:sqrt(2**2+4**2),'taylor-two':2/2,'double-mean':12/4,'double-improper':1,
  radius:3,maclaurin:-1/3,'binomial-series':(-2)*(-3)*(-4)/6,dirichlet:(2+6)/2,'dot-space':1/sqrt(1+4+4),
  distance:Math.asin(1/sqrt(2)),triple:1/2,'line-two':1/2,green:-p,flux:2,gauss:3*4*p/3,stokes:2*p,
  inertia:2*(9+16),elasticity:2,surplus:10+3**2,difference:6/(1-.8),
  'det-sign':(-1)**3,'det-row':-1*3*2,'det-linear':2*2,cofactor:(-1)**5*7,'det-product':(-2)**2/3,
  vandermonde:(2-1)*(4-1)*(4-2),adjoint:1,rank:2,'rank-one':1,'rank-product':5-3,'null-basis':6-3,
  'system-from-solutions':3-1,'quadratic-extrema':4*2**2,
  event:.5+.4-.2,'event-count':3,classical:6/36,'geometric-prob':1/4,conditional:.12/.3,bayes:6/(2+6),
  'independent-event':.6*(1-.2),cdf:.7-.45,pmf:(2+3)/(1+2+3),binomial:6/16,'geometric-dist':(2/3)**2/3,
  hypergeom:3*7/45,poisson:2*exp(-2),'uniform-dist':(5-3)/(5-1),exponential:exp(-3*2),'joint-table':.7-.4,
  'extreme-dist':.5**3,'ratio-dist':.5,expectation:3*2-2*(-1)+1,moments:1/4,variance:3*4**2,
  covariance:2+3-2,correlation:-1,chebyshev:4/4**2,lln:.3,clt:3*sqrt(100),empirical:3/4,quantile:1-.05,
  'mle-boundary':Math.max(1,4,2),'ci-difference':8+12-2,
}
it('复算单选题数值，核对干扰项和打乱后的正确答案',()=>{
  const choices=independent.questions.filter(q=>q.kind==='choice')
  expect(choices).toHaveLength(256)
  const covered:string[]=[]
  for(const q of choices){
    const options=q.options!
    // 矩阵的 4×2 和 2×4 不是乘积相等的两种写法。
    const right='ABCD'.indexOf(q.answer!)
    if(q.topic==='mat-multiply'){
      expect(options[right]).toBe('$4\\times2$')
      continue
    }
    // 单位圆盘边缘密度的两个干扰项是常数，正确答案是竖直弦长除以面积。
    if(q.topic==='uniform-region'){
      const xs=[-.8,0,.5]
      const matching=options.filter(s=>{
        const f=compileFunction(s)
        return f&&xs.every(x=>Math.abs(f(x)-2*sqrt(1-x*x)/p)<1e-12)
      })
      expect(matching).toEqual([options[right]])
      continue
    }
    const nums=options.map(numberValue)
    const defined=nums.filter(n=>n!==undefined)
    if(defined.length<2)continue
    for(let i=0;i<defined.length;i++)for(const n of defined.slice(i+1))expect(Math.abs(n-defined[i]),q.topic).toBeGreaterThan(1e-9)
    if(['limit-sides','multi-limit'].includes(q.topic)){
      expect(options[right]).toEqual('不存在')
      continue
    }
    covered.push(q.topic)
    const match=nums.map((n,i)=>n!==undefined&&Math.abs(n-choiceValues[q.topic])<1e-9?i:-1).filter(i=>i>=0)
    expect(match,q.id).toEqual([right])
  }
  expect(covered).toHaveLength(95)
  expect(new Set(covered)).toEqual(new Set(Object.keys(choiceValues)))
})
