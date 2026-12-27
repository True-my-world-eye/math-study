import {describe,test,expect} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import katex from 'katex'
import {diagrams} from '../../src/labs/Experiments'
import {labs,inLabs} from '../../src/labs/catalog'
import {topicIndex} from '../../src/core/library'
import {tracks} from '../../src/core/model'
import {rectangleSum} from '../../src/labs/Graphs'
import {normalCDF,normalRange,normalQuantile,chiQuantile,binomial,binomialRange,poisson,choose} from '../../src/labs/stat'
import {list} from '../../src/labs/common'

export function mathCheck(tex:string){katex.renderToString(tex,{throwOnError:true,strict:'ignore',trust:false})}
function checkRich(s:string){
  const tokens=s.split('$$')
  expect(tokens.length%2).toBe(1)
  for(const [i,text] of tokens.entries()){
    if(i%2)mathCheck(text)
    else{
      const items=text.split('$')
      expect(items.length%2,s).toBe(1)
      for(let j=1;j<items.length;j+=2)mathCheck(items[j])
    }
  }
}
describe('实验室目录',()=>{
  test('所有工具的关联考点都存在',()=>{
    expect(labs.length).toBe(new Set(labs.map(l=>l.id)).size)
    for(const lab of labs)for(const id of lab.topics)expect(topicIndex.has(id),lab.id+'/'+id).toBe(true)
    expect(tracks.map(n=>inLabs(n).length)).toEqual([79,48,69])
    expect(Object.keys(diagrams).sort()).toEqual(labs.filter(l=>l.type==='graph').map(l=>l.id).sort())
  })
  for(const [id,def] of Object.entries(diagrams))test(id+' 默认、预设与端点均能生成合法公式和图形',()=>{
    const samples=[def.inputs.map(v=>v[5]),def.inputs.map(v=>v[2]),def.inputs.map(v=>v[3]),...def.presets.map(p=>p[1])]
    for(const s of samples){
      expect(s).toHaveLength(def.inputs.length)
      s.forEach((v,i)=>{
        const [sym,,a,b,step]=def.inputs[i]
        mathCheck(sym)
        expect(v).toBeGreaterThanOrEqual(a);expect(v).toBeLessThanOrEqual(b)
        expect((v-a)/step).toBeCloseTo(Math.round((v-a)/step),8)
      })
      const {picture,values,why,formula,note}=def.render(...s)
      mathCheck(formula??def.formula);checkRich(why);checkRich(note??'')
      for(const [,v] of values)if(typeof v==='number')expect(Number.isFinite(v)).toBe(true)
      const svg=renderToStaticMarkup(picture)
      expect(svg).not.toMatch(/NaN|Infinity|无定义|undefined/)
      expect(svg).toContain('role="img"')
    }
  })
  test('右端点和与切片的极限',()=>{
    expect(rectangleSum(10)).toBeCloseTo(10.395)
    expect(rectangleSum(200)).toBeGreaterThan(9)
    expect(diagrams.order.render(.5,.25).values.map(v=>v[1])).toEqual(['0.25 → 0.5','0.25 → 0.5','1 / 6'])
    expect(diagrams.slice.render(3,0).values[1][1]).toBeCloseTo(18*Math.PI)
    expect(diagrams.tangent.render(0).values[0][1]).toBe('两点重合')
  })
  test('极端参数仍有数学意义',()=>{
    expect(diagrams.linear.render(0,0,0,0).values[2][1]).toBe(0)
    expect(diagrams.mean.render(-.9,1.8).values[2][1]).toBe('0.9')
    expect(diagrams.supply.render(4,1,9,2).values[0][1]).toBe(0)
    expect(diagrams.sums.render(-1,15).values[1][1]).toBe('发散')
    expect(diagrams['multi-limit'].render(2,1,.01).values[1][1]).toBeCloseTo(.5)
  })
})
describe('概率分布数值验证',()=>{
  test('标准正态面积与尾部',()=>{
    expect(normalRange(-1,1)).toBeCloseTo(.682689492137086,12)
    expect(normalCDF(-8)*1e16).toBeCloseTo(6.22096057427,9)
    expect(normalRange(7,8)).toBeGreaterThan(1e-12)
    expect(normalQuantile(.975)).toBeCloseTo(1.95996398454,10)
    for(const z of [-3,-1,-.1,.5,1,3])expect(normalQuantile(normalCDF(z))).toBeCloseTo(z,10)
  })
  test('卡方两侧分位点',()=>{
    expect(chiQuantile(.975,9)).toBeCloseTo(19.0227677986,8)
    expect(chiQuantile(.025,9)).toBeCloseTo(2.70038949998,8)
    expect(chiQuantile(.95,1)).toBeCloseTo(3.84145882069,8)
  })
  test('概率质量及退化情形',()=>{
    expect(choose(10,3)).toBe(120)
    expect(poisson(0,0)).toBe(1)
    expect(poisson(4,2)).toBeCloseTo(8*Math.exp(-4),12)
    expect(list(100).reduce((n,k)=>n+poisson(8,k),0)).toBeCloseTo(1,12)
    expect(binomial(10,.5,5)).toBeCloseTo(252/1024,12)
    expect(binomialRange(1000,.85,0,1000)).toBeCloseTo(1,9)
    expect(binomialRange(100,0,0,0)).toBe(1)
    expect(binomialRange(100,1,0,99)).toBe(0)
  })
})
