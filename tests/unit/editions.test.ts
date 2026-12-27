import {expect,it} from 'vitest'
import {dataFor} from '../../src/core/library'
import {historyOf} from '../../src/core/history'
import {paperLink,selectBank,yearVariants} from '../../src/core/select'
import {asEntry,makeRun} from '../../src/core/run'
import type {Question} from '../../src/core/model'
const a={id:'p3-1996-19',topic:'a',kind:'written',chapter:'p1',points:10,paper:{track:3,year:1996,variant:'Ⅳ',no:19,label:'11',printedPoints:7}} as Question
const b:Question={...a,id:'p3-1996-40',paper:{...a.paper!,variant:'Ⅴ',no:40,group:a.id}}
const data=dataFor(3,[a,b],[],[])
const s={source:'old',subject:'',kind:'',chapter:'',topic:'',status:'',query:'',from:'',until:''}
it('按卷别回到早年来源，保留题面标分与站内练习分',()=>{
  expect(yearVariants([a,b])).toEqual(['Ⅳ','Ⅴ'])
  expect(decodeURIComponent(paperLink(b.paper!))).toBe('/paper/1996?variant=Ⅴ')
  expect(paperLink({year:2021})).toBe('/paper/2021')
  expect(b.paper!.printedPoints).toBe(7)
  expect(asEntry(b).points).toBe(10)
})
it('按练习状态合并重题，不搬运其他卷的成绩，保留年份始终生效',()=>{
  const h0=historyOf([],[])
  expect(selectBank(data,h0,s)).toEqual([a])
  expect(selectBank(data,h0,{...s,editions:true})).toEqual([a,b])
  const r=makeRun(3,'practice','test',[asEntry(b)])
  Object.assign(r.items[0],{earned:6,openedAt:1,gradedAt:1})
  const h=historyOf([r],[])
  expect(selectBank(data,h,s)).toEqual([b])
  expect(selectBank(data,h,{...s,status:'wrong'})).toEqual([b])
  expect(selectBank(data,h,{...s,status:'new'})).toEqual([])
  expect(selectBank(data,h,{...s,status:'new',editions:true})).toEqual([a])
  expect(h.reviews.has(a.id)).toBe(false)
  expect(selectBank(dataFor(3,[a,b],[],[1996]),h,{...s,editions:true})).toEqual([])
})
