import {describe,test,expect} from 'vitest'
import {numberValue,compileFunction} from '../../src/core/numeric'
import {rational,eliminate,asMatrix,pasteMatrix,identity,multiply,transpose,type Matrix} from '../../src/labs/matrix'
import {bisect,integrate,sampleData,derivative,expression,limitRows} from '../../src/labs/numerics'
import {workDefs} from '../../src/labs/FunctionLab'
import {list} from '../../src/labs/common'
import {labs} from '../../src/labs/catalog'

describe('输入语法与误差',()=>{
  test('带括号的根式、嵌套分式、上标',()=>{
    expect(numberValue('２²＋３³')).toBe(31)
    expect(numberValue('2⁻²')).toBe(.25)
    expect(numberValue('\\frac{\\sqrt{2}}{\\frac34}')).toBeCloseTo(4*Math.SQRT2/3)
    expect(numberValue('1½')).toBeUndefined()
    expect(numberValue('2[3)')).toBeUndefined()
    expect(numberValue('x')).toBeUndefined()
    expect(numberValue('cbrt(-8)')).toBe(-2)
    expect(numberValue('ln(0)^0')).toBeUndefined()
  })
  test('函数只允许 x 和白名单数学函数',()=>{
    expect(expression('2x²-3x+1')(4)).toBe(21)
    expect(expression('log10(100)+x')(4)).toBe(6)
    expect(expression('sqrt(1-x^2)')(2)).toBeNaN()
    expect(expression('1/x')(0)).toBeNaN()
    expect(expression('tan(x)')(Math.PI/2)).toBeNaN()
    expect(expression('cos(x)²+sin(x)^2')(.4)).toBeCloseTo(1,14)
    for(const attempt of ['window','1/2x','alert(x)','x.y','[]','y','Date.now()','__proto__','x**2','x=>3','x'.repeat(150),'exp()'])
      expect(compileFunction(attempt),attempt).toBeUndefined()
  })
  test('导数不把尖点和端点错误地估成零',()=>{
    expect(derivative(Math.abs,0).estimate).toBeUndefined()
    expect(derivative(x=>.00025*Math.abs(x),0).estimate).toBeUndefined()
    expect(derivative(x=>x*(30-.5*x-.25*Math.abs(x-20))-150-5*x-.25*x**2,20).estimate).toBeUndefined()
    expect(derivative(x=>(x-.5)*(990-4*x)-1000,124).estimate).toBeCloseTo(0,7)
    expect(derivative(x=>x+1e14,1).estimate).toBeUndefined()
    expect(derivative(Math.sqrt,0).estimate).toBeUndefined()
    expect(derivative(Math.exp,1).estimate).toBeCloseTo(Math.E,8)
    expect(derivative(x=>x*x,2).estimate).toBeCloseTo(4,8)
    const r=limitRows(expression('abs(x)/x'),0)
    expect(r.every(v=>v.left===-1&&v.right===1)).toBe(true)
  })
  test('复化积分、反向限与奇点',()=>{
    expect(integrate(Math.sin,0,Math.PI,48).w).toBeCloseTo(2,8)
    expect(integrate(x=>x**3,2,0,4).w).toBe(-4)
    expect(integrate(x=>1/(x-.1),-1,1,20).stable).toBe(false)
    expect(()=>integrate(x=>1/x,-1,1,20)).toThrow()
    expect(()=>integrate(x=>x,0,1,9)).toThrow()
    expect(integrate(x=>Math.sin(128*Math.PI*x)**2,0,1,16).stable).toBe(false)
  })
  test('二分发现端点、间断和同号',()=>{
    expect(bisect(x=>x*x-2,0,2,45).x).toBeCloseTo(Math.sqrt(2),11)
    expect(bisect(x=>x,0,2).x).toBe(0)
    expect(()=>bisect(x=>1/x,-1,1)).toThrow()
    expect(()=>bisect(x=>x*x,-1,1)).toThrow()
    expect(bisect(x=>1/(x-.035),-1,1).good).toBe(false)
  })
  test('样本方差分母和中位数',()=>{
    const {mean,median,variance,population}=sampleData('1 3，2、4')
    expect([mean,median,population]).toEqual([2.5,2.5,1.25])
    expect(variance).toBeCloseTo(5/3)
    expect(sampleData('1,1,1').variance).toBe(0)
    expect(()=>sampleData('3, 1/0')).toThrow()
  })
  test('每个工作台都有可运行的默认值',()=>{
    expect([...Object.keys(workDefs),'matrix','product'].sort()).toEqual(labs.filter(l=>l.type==='work').map(l=>l.id).sort())
    for(const item of Object.values(workDefs))expect(item.solve(...item.fields.map(f=>f[1])).values.length).toBeGreaterThan(0)
  })
})

const text=(a:Matrix)=>a.map(row=>row.map(v=>v.text()))
describe('有理数消元',()=>{
  test('数值约分和格式错误',()=>{
    expect(rational('0.15/-0.2').text()).toBe('-3/4')
    expect(rational('-0/4').text()).toBe('0')
    expect(rational('−.05').text()).toBe('-1/20')
    expect(pasteMatrix('1 2 3;4 5 6')).toHaveLength(2)
    expect(()=>pasteMatrix('1 2 3;4 5')).toThrow()
    expect(()=>rational('')).toThrow()
    expect(()=>rational('3/0')).toThrow()
  })
  test('唯一解、逆矩阵与行列式',()=>{
    const A=asMatrix(pasteMatrix('1 2 -1; 2 1 1; 1 -1 3'))
    const r=eliminate(A,['2','7','8'].map(rational))
    expect(r.rank).toBe(3)
    expect(r.determinant?.text()).toBe('-3')
    expect(r.particular?.map(v=>v.text())).toEqual(['1','2','3'])
    expect(text(multiply(A,r.inverse!))).toEqual(text(identity(3)))
  })
  test('奇异、矛盾、矩形和零矩阵',()=>{
    const s=asMatrix(pasteMatrix('1 -1; 2 -2'))
    expect(eliminate(s,['1','3'].map(rational)).consistent).toBe(false)
    expect(eliminate(s,['1','2'].map(rational)).kernel[0].map(v=>v.text())).toEqual(['1','1'])
    expect(eliminate(asMatrix([['0','0']]),[rational('1')]).kernel).toHaveLength(2)
    expect(eliminate(asMatrix([['0','0']]),[rational('1')]).determinant).toBeUndefined()
    expect(()=>multiply(s,asMatrix([['1']]))).toThrow()
  })
  test('验证 250 个矩阵的秩、核空间、方程组和所有中间行变换',()=>{
    let seed=4827
    const pick=()=>{seed=seed*48271%2147483647;return seed%9-4}
    for(let j=0;j<250;j++){
      const n=j%5+1,m=Math.floor(j/5)%5+1
      const A=asMatrix(list(n).map(()=>list(m).map(()=>String(pick()))))
      const b=list(n).map(()=>rational(String(pick())))
      const r=eliminate(A,b)
      expect(r.rank+r.kernel.length).toBe(m)
      expect(eliminate(transpose(A),list(m).map(()=>rational('0'))).rank).toBe(r.rank)
      for(const v of r.kernel)expect(multiply(A,v.map(x=>[x])).flat().every(x=>x.zero)).toBe(true)
      if(r.particular)expect(multiply(A,r.particular.map(x=>[x])).flat().map(x=>x.text())).toEqual(b.map(x=>x.text()))
      if(r.inverse)expect(text(multiply(A,r.inverse))).toEqual(text(identity(n)))
      const augmented=A.map((row,i)=>[...row,b[i]])
      for(const {rows} of r.steps){
        const E=rows.map(v=>v.slice(m+1))
        expect(text(multiply(E,augmented))).toEqual(text(rows.map(v=>v.slice(0,m+1))))
      }
    }
  })
})
