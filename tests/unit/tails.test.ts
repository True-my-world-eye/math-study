import {expect,test} from 'vitest'
import {chiDensity,fisherCDF,fisherDensity,fisherQuantile,studentCDF,studentDensity,studentQuantile} from '../../src/labs/tails'
import {normalCDF} from '../../src/labs/stat'

test('标准 t、F 上侧分位点和 Cauchy 特例',()=>{
  expect(studentQuantile(.975,9)).toBeCloseTo(2.2621571627982,10)
  expect(studentQuantile(.95,12)).toBeCloseTo(1.78228755564916,10)
  expect(fisherQuantile(.95,5,10)).toBeCloseTo(3.32583453041301,10)
  expect(fisherQuantile(.95,1,1)).toBeCloseTo(Math.tan(.95*Math.PI/2)**2,9)
  for(const x of [-3,-1,0,1,2.5]){
    expect(studentCDF(x,1)).toBeCloseTo(.5+Math.atan(x)/Math.PI,13)
    expect(studentDensity(x,1)).toBeCloseTo(1/Math.PI/(1+x*x),13)
  }
})
test('密度端点及直接计算的小尾概率',()=>{
  expect(fisherDensity(0,2,7)).toBe(1)
  expect(chiDensity(0,2)).toBe(.5)
  expect(studentCDF(Infinity,4,true)).toBe(0)
  expect(fisherCDF(0,4,8)).toBe(0)
  expect(fisherCDF(Infinity,4,8)).toBe(1)
  expect(studentCDF(80,30,true)).toBeGreaterThan(0)
  expect(fisherCDF(1e5,12,34,true)).toBeGreaterThan(0)
  expect(studentCDF(3,600)).toBeLessThan(normalCDF(3))
})
test('互换自由度与 t² 对照',()=>{
  for(const n of [1,2,6,25,90,300])for(const m of [1,4,20,40,300])for(const p of [.001,.025,.5,.95,.999]){
    const x=fisherQuantile(p,n,m),t=studentQuantile(p,n)
    expect(fisherCDF(x,n,m)).toBeCloseTo(p,11)
    expect(fisherCDF(1/x,m,n,true)).toBeCloseTo(p,11)
    expect(studentCDF(t,n)).toBeCloseTo(p,11)
    expect(fisherCDF(t*t,1,n,true)).toBeCloseTo(2*Math.min(p,1-p),11)
  }
})
