import {describe,expect,test} from 'vitest'
import {dataFor} from '../../src/core/library'
import {sheetsFor,reference,matchingRows,tablesOf} from '../../src/core/reference'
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
  test('分位点下标与对应讲义约定一致',()=>{
    const rows=reference.find(v=>v.id==='inference')!.rows
    expect(rows[0].formula).toContain('z_{\\alpha/2}')
    expect(rows[2].formula.indexOf('_{\\alpha/2}')).toBeLessThan(rows[2].formula.indexOf('_{1-\\alpha/2}'))
  })
})
