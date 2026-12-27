import {describe,test,expect} from 'vitest'
import katex from 'katex'
import {models} from '../../src/labs/Calculator'
import {labs} from '../../src/labs/catalog'
import {runModel} from '../../src/labs/compute'
import {workDefs} from '../../src/labs/FunctionLab'

function check(tex:string){katex.renderToString(tex,{throwOnError:true,strict:'ignore',trust:false})}
function rich(text:string){
  for(const s of text.split('\n')){
    if(s.startsWith('$$')){expect(s.endsWith('$$')).toBe(true);check(s.slice(2,-2));continue}
    const v=s.split('$')
    expect(v.length%2,s).toBe(1)
    v.forEach((s,i)=>{if(i%2)check(s)})
  }
}
const solve=(id:string,...args:number[])=>runModel(models[id],args.map(String)).values.map(v=>v[1])
describe('专用计算器和讲解',()=>{
  test('目录全部兑现',()=>{
    expect(Object.keys(models).sort()).toEqual(labs.filter(l=>l.type==='calc').map(l=>l.id).sort())
  })
  for(const [id,m] of Object.entries(models))test(id+' 默认和预设全部可运行',()=>{
    expect(m.choices.length).toBeGreaterThanOrEqual(2)
    expect(new Set(m.fields.map(f=>f[0])).size).toBe(m.fields.length)
    check(m.formula)
    for(const args of [m.fields.map(v=>v[1]),...m.choices.map(v=>v[1])]){
      expect(args).toHaveLength(m.fields.length)
      const res=runModel(m,args.map(String))
      expect(res.values.length).toBeGreaterThan(0)
      rich(res.why);rich(res.note??'')
      res.values.forEach(([,v])=>{if(typeof v==='string')rich(v)})
    }
    expect(()=>runModel(m,m.fields.map(()=>''))).toThrow()
  })
  for(const [id,m] of Object.entries(workDefs))test(id+' 示例公式可渲染',()=>{
    for(const [name,args] of [['默认',m.fields.map(v=>v[1])] as [string,string[]],...m.choices]){
      if(['内部奇点','两端同号','间断点'].includes(name)){expect(()=>m.solve(...args)).toThrow();continue}
      const res=m.solve(...args)
      if(res.formula)check(res.formula)
      rich(res.why);rich(res.note??'')
    }
  })
})
describe('独立参考值与条件检查',()=>{
  test('高数几何与收敛',()=>{
    expect(solve('box',24,24)[0]).toBe(4)
    expect(solve('length',2,0,180)[2]).toBeCloseTo(16*Math.PI)
    expect(solve('washer',1,2).slice(0,2)).toEqual([2*Math.PI/15,Math.PI/6])
    expect(solve('spring',200,-.1,.1)[0]).toBeCloseTo(0)
    expect(solve('parts',2)[0]).toBeCloseTo(Math.E-2,11)
    expect(solve('parts',20)[0]).toBeCloseTo(.123803830762569,11)
    expect(solve('fixed',0,-1,1,3)[2]).toBe('不存在')
    expect(solve('difference',2,2,-2,15)[2]).toBe(2)
    expect(solve('stationary',1,-3,3,0)[0]).toBe(1)
    expect(solve('curve',1,0,0,0)).toEqual([2,.5,'(0, 0.5)',0])
    expect(solve('diff',3,2,.1)[2]).toBeCloseTo(1.261)
    expect(solve('powers',1)).toEqual(['发散','发散','发散'])
  })
  test('多个变量、微分方程和特殊专题',()=>{
    expect(solve('hessian',1,1,1,-2,-2)[2]).toBe('非严格极小')
    expect(solve('hessian',1,1,1,-2,-3)[1]).toBe('无驻点')
    expect(solve('ellipse',1,1,-3,4)[0]).toBe(5)
    expect(solve('triangle',0,0,2,0,0,3,1,1,0)[3]).toBe(5)
    expect(solve('plane',1,0,0,0,1,0,0,0,1,0,0,0)[3]).toBeCloseTo(1/Math.sqrt(3))
    expect(solve('ode',2,1,2,3).slice(-2)).toEqual([2,5])
    expect(solve('ode',2,5,2,0).slice(-2)).toEqual([2,1])
    expect(solve('radius',0,2,1)[1]).toEqual('[-2, 2)')
    expect(solve('green',0,-1,1,0,1,1,-1)[2]).toBeCloseTo(-2*Math.PI)
    expect(solve('gauss',1,1,1,1,1)[2]).toBeCloseTo(4*Math.PI)
    expect(solve('demand',100,2,25)).toEqual([50,1,1250,0])
  })
  test('线代',()=>{
    expect(solve('det3',1,2,-1,2,1,1,1,-1,3)[0]).toBe(-3)
    expect(solve('vandermonde',1,2,3,4)[0]).toBe(12)
    expect(solve('det-factor',3,5,0,1,-2)[2]).toBe(-40)
    expect(solve('adj',1,0)).toEqual([1,1])
    expect(solve('power',1,1,0,1,38)).toEqual(['1','38','0','1'])
    expect(solve('nullity',5,3,3,3)).toEqual(['唯一解',0,3])
    expect(solve('cramer',0,0,0,0,0,1)[3]).toBe('无解')
    expect(solve('eigen',0,-1,1,0)[3]).toBe('不可以')
    expect(solve('eigen',1,0,0,1)[3]).toBe('可以')
    expect(solve('trace',1,2,3,1,0,0).slice(-2)).toEqual([14,36])
    expect(solve('sylvester',1,0,0,0,1,1)[3]).toBe('不定')
    expect(solve('sylvester',1,1,1,1,1,1)[3]).toBe('半正定')
    expect(solve('square',0,2,0)).toEqual([1,1,2,0])
    expect(solve('basis',1,1,1,-1,4,2)[0]).toBe('(3, 1)')
  })
  test('概率统计',()=>{
    expect(solve('choose',10,3)).toEqual([720,120,1000,220])
    expect(solve('event',.4,.5,.2)[6]).toBe('是')
    expect(solve('binomial',3,.5,2)[0]).toBeCloseTo(.375)
    expect(solve('hyper',10,2,2,2)[1]).toBeCloseTo(1/45)
    expect(solve('wait',.5,2)[0]).toBeCloseTo(.25)
    expect(solve('poisson',2,1,1)[1]).toBeCloseTo(3*Math.exp(-2))
    expect(solve('exp',1,3,2)[2]).toBeCloseTo(Math.exp(-2))
    expect(solve('joint',1,2,2,4)[5]).toBe('是')
    expect(solve('cov',2,2,1,1,-1)[2]).toBe(0)
    expect(solve('markov',2,100,.5,.05)[3]).toBe(320)
    expect(solve('clt',10,4,64,9,11)[2]).toBeCloseTo(.954499736,8)
    expect(solve('laplace',10,.5,5,5)[0]).toBeCloseTo(252/1024)
    expect(solve('df',12,20)[3]).toBe(30)
    expect(solve('mle',5,3,5)).toEqual([6,5,6])
    expect(solve('ci',36,12,3,.95)[0]).toBeCloseTo(11.020018,6)
    expect(solve('ztest',36,12,3,11,.05)[3]).toBe('拒绝 H₀')
    expect(solve('variance-ci',10,4,5,.05)[3]).toBe(7.2)
    expect(models.ci.formula).toContain('z_{\\alpha/2}')
    const [low,high]=String(solve('variance-ci',10,4,5,.05)[2]).slice(1,-1).split(',').map(Number)
    expect(low).toBeCloseTo(36/19.022768,4)
    expect(high).toBeCloseTo(36/2.700389,4)
  })
  test('不合法参数不输出误导结论',()=>{
    const bad:Record<string,number[]>={hyper:[1,2,3,4],event:[.9,.8,.1],nullity:[2,1,1,3],basis:[1,1,2,2,3,3],green:[1,1,1,1,1,1,0],joint:[0,0,0,0],triangle:[1,2,2,4,3,6,1,0,1],powers:[1e10]}
    for(const [id,args] of Object.entries(bad))expect(()=>solve(id,...args),id).toThrow()
  })
})
