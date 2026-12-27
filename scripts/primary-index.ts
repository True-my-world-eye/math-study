import assert from 'node:assert/strict'
import digests from '../content/reading/primary-digests.json'
import {mainBooks,primaryRows,primaryKey,primaryPrint} from '../src/core/primary'
import {volumes} from '../src/core/volumes'
import type {Topic} from '../src/core/model'

export function checkPrimaryIndex(topics:Topic[]){
  const expected=new Map(topics.map(t=>[t.id,t]))
  const pages=new Map(digests.map(d=>[primaryKey(d.book,d.page),d]))
  const used=new Set<string>()
  const supporting=new Map([['quadratic-extrema','先修原页'],['economic-ode','先修原页'],['taylor-two','先修原页'],['system-from-solutions','相关原页']])
  assert.equal(digests.length,pages.size,'重复原页')
  for(const row of primaryRows){
    const {topic,book,kind,section,note}=row
    const tp=expected.get(topic)
    assert(tp&&Object.hasOwn(mainBooks,book)&&tp.chapter[0]===mainBooks[book].subject,topic+' 原书索引跨科或重项')
    assert.equal(kind,supporting.get(topic)??'主讲原页',topic+' 参考性质有误')
    assert(section&&note&&row.pages.length&&new Set(row.pages).size===row.pages.length,topic+' 阅读引导不完整')
    expected.delete(topic)
    for(const n of row.pages){
      const key=primaryKey(book,n)
      const page=pages.get(key)
      assert(page&&Number.isSafeInteger(n)&&n>0&&n<=volumes[book],topic+' 书页越界或未审核')
      assert.equal(page.printed,primaryPrint(book,n),topic+' 正文页码与 PDF 不符')
      assert(page.printed>0&&page.bytes>1000&&/^[0-9a-f]{64}$/.test(page.sha256),key+' 书页摘要无效')
      used.add(key)
    }
    for(const hit of note.matchAll(/(\d+)页/g))assert(row.pages.includes(Number(hit[1])),topic+' 导读页不在本节内')
  }
  assert(!expected.size,'缺少对应书页 '+[...expected.keys()].join(' '))
  assert.equal(used.size,pages.size,'有未引用的书页')
  console.log('考点原页',primaryRows.length,'节，主讲',primaryRows.filter(r=>r.kind==='主讲原页').length,'节，去重',pages.size,'页')
}
