import {expect,it} from 'vitest'
import katex from 'katex'
import {independent} from '../../src/core/library'
import {mathKeys,moveField,type Field,type MathKey} from '../../src/core/math-edit'
import {readNumber,numberValue} from '../../src/core/numeric'

const at=(text='',start=text.length,end=start):Field=>({text,start,end})
type Action=Exclude<MathKey,'撤销'>
const write=(...keys:Action[])=>keys.reduce((f,k)=>moveField(f,k),at())

it('键盘与评分共用算式，根号、光标、负幂和退格',()=>{
  expect(mathKeys).toHaveLength(30)
  expect(write('√','2',')','÷','2')).toEqual(at('√(2)÷2'))
  expect(write('2','xⁿ','−','3')).toEqual(at('2^(−3)',5))
  expect(write('π','×','ln','⌫')).toEqual(at('π×'))
  expect(write('1','2','←','3','→','4')).toEqual(at('1324'))
  expect(write('←','→','⌫')).toEqual(at())
  expect(moveField(at('🍀+2',2),'⌫')).toEqual(at('+2',0))
  expect(moveField(at('2+(1+8)÷3',3,6),'√')).toEqual(at('2+(√(1+8))÷3',9))
  expect(moveField(at('1+8',0,3),'xⁿ')).toEqual(at('(1+8)^()',7))
  expect(moveField(at('1+8',0,3),'ln')).toEqual(at('ln(1+8)'))
  expect(moveField(at('1+8',0,3),'⌫')).toEqual(at())
  expect(moveField(at('1+8',0,3),'←')).toEqual(at('1+8',0))
  expect(moveField(at('1+8',0,3),'→')).toEqual(at('1+8'))
  expect(moveField(at('1+8',0,3),'7')).toEqual(at('7'))
})
it('区分科学计数法、常数、相邻乘法和分母的括号',()=>{
  expect(write('1','÷','2','π').text).toBe('1÷2×π')
  expect(write('1','÷','(','2','π',')').text).toBe('1÷(2×π)')
  expect(write('3','e','−','3').text).toBe('3×e−3')
  expect(numberValue(write('3','e','−','3').text)).toBe(3*Math.E-3)
  expect(numberValue(write('3','e','2').text)).toBe(6*Math.E)
  expect(readNumber('3e-3')?.value).toBe(.003)
  expect(readNumber('3e-3')?.formula).toContain('10^{-3}')
  expect(readNumber('1/2π')).toBeUndefined()
  expect(readNumber('1÷2×π')?.formula).toBe('\\frac{1}{2}\\cdot \\pi')
  expect(readNumber('1/(2π)')?.formula).toBe('\\frac{1}{2\\cdot \\pi}')
  expect(readNumber('\\frac1\\pi')?.value).toBeCloseTo(1/Math.PI)
  expect(readNumber('(-2)^2')?.formula).toBe('{\\left(-2\\right)}^{2}')
  expect(readNumber('-2^2')?.formula).toBe('-{2}^{2}')
})
it('解析过的输入只显示受限符号，非法或超长输入不产生预览',()=>{
  for(const s of ['a+b','1+','\\href{bad}{1}','<img>','\\color{blue}x','0/0','sin(','()','√(-1)','1'.repeat(300)]){
    expect(readNumber(s)).toBeUndefined()
  }
  const deep='('.repeat(19)+'1'+')'.repeat(19)
  expect(readNumber(deep)).toEqual({value:1,formula:undefined})
})
it('预览和判分的数值一致，全部参考值能安全渲染',()=>{
  const samples=['π÷2','√(2)','2^(−3)','e^(-1)','50%','π/2-sin(π/2)','abs(-2)','cbrt(-8)','log10(100)',
    'ln(4/3)','asin(0.5)','sqrt(2)/2','(-1)^3','1-(2+4)/3','\\frac1\\pi','(-1)-(-3)','2/3/4','1e-3',
    ...independent.questions.filter(q=>q.kind==='fill').map(q=>q.answer!)]
  for(const s of samples){
    const result=readNumber(s)
    expect(result?.value,s).toEqual(numberValue(s))
    expect(result?.formula,s).toBeTruthy()
    expect(katex.renderToString('\\displaystyle '+result!.formula!,{throwOnError:true,strict:'error',trust:false})).not.toContain('katex-error')
  }
})
