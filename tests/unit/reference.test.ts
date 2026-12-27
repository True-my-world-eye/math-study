import {describe,expect,test} from 'vitest'
import {dataFor} from '../../src/core/library'
import {sheetsFor,reference,matchingRows,tablesOf,formulaTargets} from '../../src/core/reference'
import {lookup,indexContent} from '../../src/core/search'

describe('按用途速查',()=>{
  for(const t of [1,2,3] as const)test('数学'+t+' 每一行均有本卷讲义',()=>{
    const data=dataFor(t,[],[],[])
    const pages=sheetsFor(t)
    for(const r of pages.flatMap(p=>p.rows))expect(data.topicsMap.has(r.topic),r.topic).toBe(true)
    expect(pages.some(p=>p.id==='fields')).toBe(t===1)
    expect(pages.some(p=>p.id==='probability')).toBe(t!==2)
    expect(pages.some(p=>p.id==='economics')).toBe(t===3)
    expect(tablesOf(t,'curvature').length>0).toBe(t!==3)
    expect(tablesOf(t,'gradient').length>0).toBe(t===1)
    expect(tablesOf(t,'double-improper').length>0).toBe(t===3)
    expect(matchingRows(pages,'正切半角代换').length).toBe(t===3?0:1)
    expect(lookup(indexContent(data),'二阶逆矩阵','公式')[0].path).toBe('/tables/matrix?row=4')
    expect(matchingRows(pages,'马尔可夫链')).toHaveLength(0)
  })
  test('按函数和运算直达公式行，保留括号、符号与指数',()=>{
    const index=indexContent(dataFor(2,[],[],[]))
    for(const [path,...queries] of [
      ['derivatives','求导公式表','导数表'],
      ['derivatives?row=1','1/x的导数','x²的导数','x^3求导','x的平方怎么求导'],
      ['derivatives?row=2','eˣ求导','e的x次方的导数','e^x','(e^x)′','e^{x}求导'],
      ['derivatives?row=3','lnx的导数','求 ln(x) 的导数','\\ln x 求导'],
      ['derivatives?row=4','正弦函数求导','cos(x)的导数'],
      ['derivatives?row=7','arcsinx求导','反余弦函数的导数'],
      ['antiderivative?row=1','x平方积分','x^-2的不定积分','xⁿ积分','1/x²的积分'],
      ['antiderivative?row=2','x⁻¹积分','x^−1积分','x^(-1)的积分','1/x积分','1/x的积分','1/x的不定积分','∫1/x dx','\\int\\frac{dx}{x}','\\int\\frac{1}{x}\\,dx'],
      ['antiderivative?row=3','e^x的积分'],
      ['antiderivative?row=5','求正切函数的原函数'],
      ['antiderivative?row=9','1/(1+x²) 的积分'],
      ['antiderivative?row=10','1/(x^2-1)积分'],
      ['methods?row=8','ln(x) 的积分'],
      ['taylor?row=1','e^x泰勒展开'],
      ['taylor?row=9','\\sqrt{1+x}麦克劳林展开']
    ])for(const text of queries){
      expect(lookup(index,text,'全部')[0]?.path,text).toBe('/tables/'+path)
      expect(lookup(index,text,'公式')[0]?.path,text).toBe('/tables/'+path)
      expect(matchingRows(sheetsFor(2),text)[0]?.id,text).toBe(path.split('?')[0])
    }
    for(const text of ['e^x-1','1/x的定积分','x²-1积分','x+1/x积分','sin(2x)求导','1999-2','sinx/x','sec x^2积分','1/(1-x²)的积分']){
      expect(formulaTargets(text),text).toEqual([])
    }
    expect(lookup(index,'等价代换原则','全部')[0]?.path).toBe('/topic/equivalent?section=concept')
    for(const r of reference.find(s=>s.id==='antiderivative')!.rows)expect(r.formula.match(/\+C/g)?.length).toBe(r.formula.match(/\\int/g)?.length)
  })
  test('分位点下标与对应讲义约定一致',()=>{
    const rows=reference.find(v=>v.id==='inference')!.rows
    expect(rows[0].formula).toContain('z_{\\alpha/2}')
    expect(rows[2].formula.indexOf('_{\\alpha/2}')).toBeLessThan(rows[2].formula.indexOf('_{1-\\alpha/2}'))
  })
})
