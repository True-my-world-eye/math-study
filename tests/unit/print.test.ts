import {describe,expect,it} from 'vitest'
import {paginate} from '../../src/core/paginate'

describe('A4 pagination',()=>{
  it('balances a final isolated question',()=>expect(paginate([25,25,25,25],75).map(p=>p.length)).toEqual([2,2]))
  it('does not split a long original solution image',()=>{
    const pages=paginate([10,200,15,15,30],100,new Set([4]))
    expect(pages.map(p=>p.length)).toEqual([1,1,2,1])
    expect(pages[1][0].scale).toBe(.5)
  })
  it('keeps the order with realistic paper sizes',()=>{
    const heights=[190,132,153,133,165,231,195,248,136,246,144,107,106,89,111,86,159,113,132,89,167,101,278]
    const pages=paginate(heights,923)
    expect(pages.flat().map(b=>b.height)).toEqual(heights)
    expect(pages.length).toBe(5)
    expect(pages.every(p=>p.length>=2&&p.reduce((s,i)=>s+i.height,0)<=923)).toBe(true)
  })
  it('rejects invalid sizes',()=>{
    expect(()=>paginate([1,NaN],10)).toThrow()
    expect(()=>paginate([1,5],0)).toThrow()
  })
})
