import {test,expect} from 'vitest'
import {dataFor,independent} from '../../src/core/library'
import {printedFor,pointers,printMatch} from '../../src/core/printed'
import {tracks} from '../../src/core/model'
import {keyOf,type Note} from '../../src/core/history'
import {printBookmark} from '../../src/core/volumes'
import {resolveNote} from '../../src/core/review'
import {indexContent} from '../../src/core/search'
import {tagTitle} from '../../src/core/practice'

test('讲义页码分清具体内容与先修信息，不把大纲提及当作讲解',()=>{
  const all=independent.topics.map(tp=>printedFor(tp.id))
  expect(all.every(entry=>entry.pages.length)).toBe(true)
  expect(all.filter(entry=>!!entry.help)).toHaveLength(3)
  expect(all.filter(entry=>!entry.help).flatMap(entry=>entry.pages)).toHaveLength(494)
  expect(printedFor('section').pages.map(v=>[v.title,v.n])).toEqual([['张宇 · 基础 30 讲（高等数学）',275]])
  expect(printedFor('parity').pages[0].n).toBe(5)
  expect(printedFor('equivalent').pages.map(p=>p.n)).toEqual([20,44])
  expect(printedFor('taylor-two').help?.topic).toBe('mixed')
  expect(printedFor('economic-ode').help?.topic).toBe('linear-ode')
  expect(printedFor('quadratic-extrema').help?.topic).toBe('orth-form')
  expect(printedFor('constructor').pages).toHaveLength(0)
})
for(const t of tracks)test('数'+t+' 可用题号和版次反查，纸书标记与桌面端共用原编号',()=>{
  const all=pointers(t),data=dataFor(t,[],[],[])
  expect(all).toHaveLength([0,1959,1607,1821][t])
  expect(all.filter(v=>v.series==='j')).toHaveLength(660)
  expect(all.every(row=>row.topics.every(id=>!!tagTitle(id))&&!!printBookmark(t,row.resource,row.id))).toBe(true)
  const hit=all.filter(row=>printMatch(row,'660 第４题'))
  expect(hit).toHaveLength(1)
  expect(hit[0].topics).toContain('equivalent')
  expect(hit[0].title).toContain(t===3?'2026':'2027')
  expect(printMatch(hit[0],'等价 4')).toBe(true)
  const w=all.find(row=>row.id==='z'+t+'q-bc01-5')!
  expect(printMatch(w,'基础篇 1000 等价 5')).toBe(true)
  expect(printMatch(w,'基础篇 1000 第15题')).toBe(false)
  for(const v of [hit[0],w]){
    const n:Note={kind:v.resource,track:t,id:v.id,key:keyOf(t,v.resource,v.id),read:true,text:'纸书标记',updated:1}
    const url='/textbooks?item='+v.id
    expect(resolveNote(n,data).path).toBe(url)
    expect(indexContent(data,[n]).some(item=>item.path===url)).toBe(true)
  }
  expect(printBookmark(t,'workbook','z1q-bc01-999')).toBeUndefined()
})
